-- Antes el único acceso admin era un usuario/contraseña fijos en los secretos
-- de Cloudflare (ADMIN_USERNAME/ADMIN_PASSWORD), que no se podían cambiar sin
-- redeploy. Ahora viven en esta tabla de una sola fila (id = 1), con la
-- contraseña en hash (PBKDF2-SHA256, ver lib/admin/password.ts), para poder
-- cambiarlos desde /admin/cuenta y para el flujo de "olvidé mi contraseña".
-- La cuenta sigue siendo una sola, compartida por quien necesite entrar.
--
-- recovery_email: correo alterno opcional para recibir el enlace de
-- recuperación en vez del correo de acceso (útil si se te olvida también el
-- correo con el que entras). reset_token_hash/reset_token_expires_at: token
-- de un solo uso para restablecer la contraseña, con vencimiento corto.
CREATE TABLE admin_credentials (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	email TEXT NOT NULL,
	password_hash TEXT NOT NULL,
	recovery_email TEXT,
	reset_token_hash TEXT,
	reset_token_expires_at TEXT,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO admin_credentials (id, email, password_hash)
VALUES (
	1,
	'ruacristian68@gmail.com',
	'pbkdf2$100000$niKLj/qgbcWmGD/O3/CbQw==$bhwv8nCDJxAfErW2hXF3s5lHXd7FxPZGVBwLpaxS8YI='
);
