-- Messages du formulaire de contact. Rien d'autre n'est conservé : ni adresse IP, ni navigateur.
-- Les limites répètent celles de src/shared/contact-form.ts : la base refuse ce que l'API laisserait passer.
CREATE TABLE contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
  email TEXT NOT NULL CHECK (length(email) BETWEEN 3 AND 254),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 20 AND 3000),
  -- ISO 8601 en UTC : l'ordre alphabétique est l'ordre chronologique.
  -- « IS » et non « = » : une date illisible donne NULL, que CHECK laisserait passer avec « = ».
  received_at TEXT NOT NULL CHECK (received_at IS strftime('%Y-%m-%dT%H:%M:%fZ', received_at))
) STRICT;

CREATE INDEX contact_messages_received_at ON contact_messages (received_at);
