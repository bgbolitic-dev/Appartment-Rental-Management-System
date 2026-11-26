
// CHANGED: added NotFoundException
import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RowDataPacket, OkPacket } from 'mysql2';

@Injectable()
export class LandlordsService {
  constructor(private db: DatabaseService) {}

  private pool = () => this.db.getPool();

  async createLandlord(first_name: string, last_name: string, email: string, phone: string, id: number) {
    const [result] = await this.pool().execute<OkPacket>(
      'INSERT INTO landlords (first_name, last_name, email, phone, id) VALUES (?, ?, ?, ?, ?)',
      [first_name, last_name, email, phone, id],
    );
    return { landlord_id: result.insertId, first_name, last_name, email, phone, id };
  }

  async getAll() {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT * FROM landlords',
    );
    return rows;
  }

  async findById(landlord_id: number) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT * FROM landlords WHERE landlord_id = ?',
      [landlord_id],
    );
    return rows[0];
  }

    // CHANGED: NEW - finds the landlord profile that belongs to a logged-in user
  async findByUserId(id: number) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT * FROM landlords WHERE id = ?',
      [id],
    );
    if (rows.length === 0) {
      throw new NotFoundException('Landlord profile not found');
    }
    return rows[0];
  }

    // CHANGED: NEW - dashboard numbers for one landlord (4 small queries)
  async getStats(landlord_id: number) {
    // 1. units by status
    const [unitRows] = await this.pool().execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS total_units,
              COALESCE(SUM(u.statusx = 'Occupied'), 0) AS occupied,
              COALESCE(SUM(u.statusx = 'Available'), 0) AS available,
              COALESCE(SUM(u.statusx = 'Under Maintenance'), 0) AS under_maintenance
       FROM units u
       JOIN properties p ON u.property_id = p.property_id
       WHERE p.landlord_id = ?`,
      [landlord_id],
    );

    

    // 2. active leases
    const [leaseRows] = await this.pool().execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS active_leases
       FROM leases l
       JOIN units u ON l.unit_id = u.unit_id
       JOIN properties p ON u.property_id = p.property_id
       WHERE p.landlord_id = ? AND l.statusx = 'Active'`,
      [landlord_id],
    );

    // 3. rent collected this month
    const [rentRows] = await this.pool().execute<RowDataPacket[]>(
      `SELECT COALESCE(SUM(rp.amount_paid), 0) AS rent_collected
       FROM rent_payments rp
       JOIN leases l ON rp.lease_id = l.lease_id
       JOIN units u ON l.unit_id = u.unit_id
       JOIN properties p ON u.property_id = p.property_id
       WHERE p.landlord_id = ? AND rp.payment_status = 'Paid'
         AND YEAR(rp.payment_date) = YEAR(CURDATE())
         AND MONTH(rp.payment_date) = MONTH(CURDATE())`,
      [landlord_id],
    );

    // 4. open maintenance requests (anything not Resolved)
    const [requestRows] = await this.pool().execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS open_requests
       FROM maintenance_requests mr
       JOIN units u ON mr.unit_id = u.unit_id
       JOIN properties p ON u.property_id = p.property_id
       WHERE p.landlord_id = ? AND mr.statusx <> 'Resolved'`,
      [landlord_id],
    );

    // Number() because MySQL returns SUM results as strings
    return {
      total_units: Number(unitRows[0].total_units),
      occupied: Number(unitRows[0].occupied),
      available: Number(unitRows[0].available),
      under_maintenance: Number(unitRows[0].under_maintenance),
      active_leases: Number(leaseRows[0].active_leases),
      rent_collected: Number(rentRows[0].rent_collected),
      open_requests: Number(requestRows[0].open_requests),
    };
  }

    // CHANGED: NEW - rent collected per month for the last 6 months (only months that have payments)
  async getIncome(landlord_id: number) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      `SELECT DATE_FORMAT(rp.payment_date, '%Y-%m') AS ym, SUM(rp.amount_paid) AS total
       FROM rent_payments rp
       JOIN leases l ON rp.lease_id = l.lease_id
       JOIN units u ON l.unit_id = u.unit_id
       JOIN properties p ON u.property_id = p.property_id
       WHERE p.landlord_id = ? AND rp.payment_status = 'Paid'
         AND rp.payment_date >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 5 MONTH)
       GROUP BY ym
       ORDER BY ym`,
      [landlord_id],
    );
    return rows.map((r) => ({ month: r.ym as string, total: Number(r.total) }));
  }

  async updateLandlord(landlord_id: number, partial: { first_name?: string; last_name?: string; email?: string; phone?: string; id?: number }) {
    const fields: string[] = [];
    const values: any[] = [];

    if (partial.first_name !== undefined) {
      fields.push('first_name = ?');
      values.push(partial.first_name);
    }
    if (partial.last_name !== undefined) {
      fields.push('last_name = ?');
      values.push(partial.last_name);
    }
    if (partial.email !== undefined) {
      fields.push('email = ?');
      values.push(partial.email);
    }
    if (partial.phone !== undefined) {
      fields.push('phone = ?');
      values.push(partial.phone);
    }
    if (partial.id !== undefined) {
      fields.push('id = ?');
      values.push(partial.id);
    }

    if (fields.length === 0) return await this.findById(landlord_id);

    values.push(landlord_id);
    const sql = `UPDATE landlords SET ${fields.join(', ')} WHERE landlord_id = ?`;
    await this.pool().execute(sql, values);
    return this.findById(landlord_id);
  }

  async deleteLandlord(landlord_id: number) {
    const [res] = await this.pool().execute<OkPacket>(
      'DELETE FROM landlords WHERE landlord_id = ?',
      [landlord_id],
    );
    return res.affectedRows > 0;
  }
}
