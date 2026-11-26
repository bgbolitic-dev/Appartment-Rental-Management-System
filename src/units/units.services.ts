import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RowDataPacket, OkPacket } from 'mysql2';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UnitsService {
  constructor(private db: DatabaseService) {}

  private pool = () => this.db.getPool();

  async createUnits(unit_number: string, bedrooms: string, bathrooms:string, rent_amount:string, statusx:string, property_id = '?') {
    const [result] = await this.pool().execute<OkPacket>(
      'INSERT INTO units (unit_number, bedrooms, bathrooms, rent_amount, statusx, property_id) VALUES (?, ?, ?, ?, ?, ?)',
      [unit_number, bedrooms, bathrooms, rent_amount, statusx, property_id],
    );
    return { unit_id: result.insertId, unit_number, bedrooms, bathrooms, rent_amount, statusx};
  }

//   // async findByUsername(username: string) {
//   //   const [rows] = await this.pool().execute<RowDataPacket[]>(
//   //     'SELECT id, username, password, role, refresh_token FROM users WHERE username = ?',
//   //     [username],
//   //   );
//   //   return rows[0];
//   // }

  async findById(unit_id: number) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT * FROM units WHERE unit_id = ?',
      [unit_id],
    );
    return rows[0];
  }

    // CHANGED: getAll now JOINs properties and the active lease/tenant, and can filter by landlord
  async getAll(landlord_id?: number) {
    let sql = `
      SELECT u.*, p.property_name, p.landlord_id,
             t.first_name AS tenant_first_name, t.last_name AS tenant_last_name
      FROM units u
      JOIN properties p ON u.property_id = p.property_id
      LEFT JOIN leases l ON l.unit_id = u.unit_id AND l.statusx = 'Active'
      LEFT JOIN tenants t ON l.tenant_id = t.tenant_id`;
    const values: any[] = [];
    if (landlord_id !== undefined) {
      sql += ' WHERE p.landlord_id = ?';
      values.push(landlord_id);
    }
    const [rows] = await this.pool().execute<RowDataPacket[]>(sql, values);
    return rows;
  }

  async updateUnits(unit_id: number, partial: { unit_number?: string;bedrooms?: string; bathrooms?:string; rent_amount?:string; statusx?:string}) {
    const fields: string[] = [];
    const values: any[] = [];
    if (partial.unit_number) {
      fields.push('unit_number = ?');
      values.push(partial.unit_number);
    }
    if (partial.bedrooms) {
      fields.push('bedrooms = ?');
      values.push(partial.bedrooms);
    }
    if (partial.bathrooms) {
      fields.push('bathrooms = ?');
      values.push(partial.bathrooms);
    }
    if (partial.rent_amount) {
      fields.push('rent_amount = ?');
      values.push(partial.rent_amount);
    }
    if (partial.statusx) {
      fields.push('statusx = ?');
      values.push(partial.statusx);
    }
    if (fields.length === 0) return await this.findById(unit_id);
    values.push(unit_id);
    const sql = `UPDATE units SET ${fields.join(', ')} WHERE unit_id = ?`;
    await this.pool().execute(sql, values);
    return this.findById(unit_id);
  }

  async deleteUnits(id: number) {
    const [res] = await this.pool().execute<OkPacket>('DELETE FROM units WHERE unit_id = ?', [id]);
    return res.affectedRows > 0;
  }

// //   async setRefreshToken(id: number, refreshToken: string | null) {
// //     await this.pool().execute('UPDATE users SET refresh_token = ? WHERE id = ?', [refreshToken, id]);
// //   }

// //   async findByRefreshToken(refreshToken: string) {
// //     const [rows] = await this.pool().execute<RowDataPacket[]>(
// //       'SELECT id, username, role FROM users WHERE refresh_token = ?',
// //       [refreshToken],
// //     );
// //     return rows[0];
// //   }
}