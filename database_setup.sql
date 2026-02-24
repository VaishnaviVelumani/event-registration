-- 1. Create Users Table
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    joined TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Events Table
DROP TABLE IF EXISTS events CASCADE;
CREATE TABLE events (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    date TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    registered_count INTEGER DEFAULT 0
);

-- 3. Create Registrations Table
DROP TABLE IF EXISTS registrations CASCADE;
CREATE TABLE registrations (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    register_number TEXT NOT NULL,
    event TEXT NOT NULL REFERENCES events(name),
    date TIMESTAMPTZ DEFAULT NOW()
);

-- Pre-seed some events so the user sees something immediately
INSERT INTO events (name, date, capacity, registered_count) VALUES
('Tech Innovation Summit', 'March 15, 2026', 50, 0),
('Annual Science Fair', 'April 22, 2026', 30, 0),
('Cultural Fest 2026', 'May 10, 2026', 100, 0)
ON CONFLICT (name) DO NOTHING;
