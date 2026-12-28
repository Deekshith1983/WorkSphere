-- Update issues.status CHECK constraint to support reporter-facing lifecycle:
-- reported -> assigned -> in_progress -> completed
-- (Retains 'resolved' and 'closed' for backward compatibility.)

CREATE TABLE issues_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reported_by INTEGER NOT NULL,
  assigned_to INTEGER,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  latitude REAL,
  longitude REAL,
  status VARCHAR(30) NOT NULL DEFAULT 'reported'
    CHECK (status IN ('reported', 'assigned', 'in_progress', 'completed', 'resolved', 'closed')),
  due_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reported_by) REFERENCES users(id),
  FOREIGN KEY (assigned_to) REFERENCES users(id)
);

INSERT INTO issues_new (id, reported_by, assigned_to, title, description, latitude, longitude, status, due_at, created_at)
SELECT id, reported_by, assigned_to, title, description, latitude, longitude, status, due_at, created_at
FROM issues;

DROP TABLE issues;
ALTER TABLE issues_new RENAME TO issues;
