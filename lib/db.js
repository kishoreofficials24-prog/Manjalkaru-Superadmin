// MySQL connection pool.
const mysql = require("mysql2/promise");
const config = require("./config");

const pool = mysql.createPool({
  ...config.db,
  connectionLimit: 10,
  charset: "utf8mb4",
  dateStrings: true, // DATE stays "2026-12-24", no time zone shift
  decimalNumbers: true, // DECIMAL comes back as a number
});

// SELECT returns rows. INSERT / UPDATE / DELETE returns { insertId, affectedRows }.
async function query(sql, params = []) {
  const [result] = await pool.query(sql, params);
  return result;
}

// All queries inside "work" are saved together, or none of them are.
async function transaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work({
      query: async (sql, params = []) => (await connection.query(sql, params))[0],
    });
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { query, transaction, close: () => pool.end() };
