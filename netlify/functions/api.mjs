import mysql from 'mysql2/promise';

const corsHeaders = {
'Content-Type': 'application/json',
'Access-Control-Allow-Origin': '*',
'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
'Access-Control-Allow-Headers': 'Content-Type',
};

async function getConnection() {
return await mysql.createConnection({
host: process.env.DB_HOST,
port: Number(process.env.DB_PORT || 4000),
user: process.env.DB_USER,
password: process.env.DB_PASSWORD,
database: process.env.DB_NAME || 'test',
ssl: {
minVersion: 'TLSv1.2',
rejectUnauthorized: true,
},
});
}

export const handler = async (event) => {
if (event.httpMethod === 'OPTIONS') {
return { statusCode: 200, headers: corsHeaders, body: '' };
}

let conn;
try {
conn = await getConnection();

await conn.execute(
CREATE TABLE IF NOT EXISTS ismlar (
id INT AUTO_INCREMENT PRIMARY KEY,
ism VARCHAR(100) NOT NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
);

if (event.httpMethod === 'POST') {
const data = JSON.parse(event.body || '{}');
const ism = (data.ism || '').trim();

if (!ism) {
return {
statusCode: 400,
headers: corsHeaders,
body: JSON.stringify({ error: 'Ism bo‘sh bo‘lmasligi kerak' }),
};
}

await conn.execute('INSERT INTO ismlar (ism) VALUES (?)', [ism]);
return {
statusCode: 201,
headers: corsHeaders,
body: JSON.stringify({ success: true, ism }),
};
}

const [rows] = await conn.execute(
'SELECT id, ism, created_at FROM ismlar ORDER BY id DESC LIMIT 50'
);

return {
statusCode: 200,
headers: corsHeaders,
body: JSON.stringify(Array.isArray(rows) ? rows : []),
};
} catch (err) {
console.error('API Error:', err);
if (event.httpMethod === 'GET') {
return {
statusCode: 200,
headers: corsHeaders,
body: JSON.stringify([]),
};
}
return {
statusCode: 500,
headers: corsHeaders,
body: JSON.stringify({ error: err.message || 'Server xatosi' }),
};
} finally {
if (conn) {
await conn.end().catch(() => {});
}
}
};
