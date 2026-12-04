import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RowDataPacket, OkPacket } from 'mysql2';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class PropertiesService {
  constructor(private db: DatabaseService) {}

  private pool = () => this.db.getPool();

    // CHANGED: new optional 6th parameter, image_url
  async createProperties(property_name: string, address: string, city: string, zip_code: string, landlord_id: number, image_url?: string) {
    const [result] = await this.pool().execute<OkPacket>(
      // CHANGED: image_url added to the columns and values
      'INSERT INTO properties (property_name, address, city, zip_code, landlord_id, image_url) VALUES (?, ?, ?, ?, ?, ?)',
      [property_name, address, city, zip_code, landlord_id, image_url || null],
    );
    return { property_id: result.insertId, property_name, address, city, zip_code, landlord_id, image_url: image_url || null };
  }

  async findById(property_id: number) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT * FROM properties WHERE property_id = ?',
      [property_id],
    );
    return rows[0];
  }

     // async findByUsername(username: string) {
   //   const [rows] = await this.pool().execute<RowDataPacket[]>(
   //     'SELECT id, username, password, role, refresh_token FROM users WHERE username = ?',
   //     [username],
   //   );
   //   return rows[0];
   // }

    // CHANGED: getAll now also counts the units of each property
  async getAll(landlord_id?: number) {
    let sql = `
      SELECT p.*,
             COUNT(u.unit_id) AS total_units,
             COALESCE(SUM(u.statusx = 'Occupied'), 0) AS occupied_units,
             COALESCE(SUM(CASE WHEN u.statusx = 'Occupied' THEN u.rent_amount ELSE 0 END), 0) AS monthly_income
      FROM properties p
      LEFT JOIN units u ON u.property_id = p.property_id`;
    const values: any[] = [];
    if (landlord_id !== undefined) {
      sql += ' WHERE p.landlord_id = ?';
      values.push(landlord_id);
    }
    sql += ' GROUP BY p.property_id ORDER BY p.property_id';
    const [rows] = await this.pool().execute<RowDataPacket[]>(sql, values);
    return rows;
  }

    // CHANGED: image_url added to the type and to the update
  async updateProperties(property_id: number, partial: { property_name?: string; address?: string; city?: string; zip_code?: string; landlord_id?: number; image_url?: string }) {
    const fields: string[] = [];
    const values: any[] = [];

    if (partial.property_name) {
      fields.push('property_name = ?');
      values.push(partial.property_name);
    }
    if (partial.address) {
      fields.push('address = ?');
      values.push(partial.address);
    }
    if (partial.city) {
      fields.push('city = ?');
      values.push(partial.city);
    }
    if (partial.zip_code) {
      fields.push('zip_code = ?');
      values.push(partial.zip_code);
    }
    if (partial.landlord_id !== undefined) {
      fields.push('landlord_id = ?');
      values.push(partial.landlord_id);
    }
    // CHANGED: NEW - the photo link
    if (partial.image_url !== undefined) {
      fields.push('image_url = ?');
      values.push(partial.image_url || null);
    }

    if (fields.length === 0) return await this.findById(property_id);

    values.push(property_id);
    const sql = `UPDATE properties SET ${fields.join(', ')} WHERE property_id = ?`;
    await this.pool().execute(sql, values);
    return this.findById(property_id);
  }

  async deleteProperties(property_id: number) {
    const [res] = await this.pool().execute<OkPacket>(
      'DELETE FROM properties WHERE property_id = ?',
      [property_id],
    );
    return res.affectedRows > 0;
  }

   //   async setRefreshToken(id: number, refreshToken: string | null) {
 //     await this.pool().execute('UPDATE users SET refresh_token = ? WHERE id = ?', [refreshToken, id]);
 //   }

 //   async findByRefreshToken(refreshToken: string) {
 //     const [rows] = await this.pool().execute<RowDataPacket[]>(
 //       'SELECT id, username, role FROM users WHERE refresh_token = ?',
 //       [refreshToken],
 //     );
 //     return rows[0];
 //   }
}