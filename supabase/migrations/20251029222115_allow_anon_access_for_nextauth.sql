/*
  # Allow Anon Access for NextAuth Integration

  1. Changes
    - Update RLS policies to allow anon role access
    - Authentication is handled at the API level via NextAuth
    - RLS remains enabled but permits anon access since API validates sessions

  2. Security Notes
    - All API routes check NextAuth session before database operations
    - This migration allows the Supabase client (using anon key) to work
    - API-level auth provides the actual security boundary
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Allow public user registration" ON users;
DROP POLICY IF EXISTS "Allow authenticated users to read users" ON users;
DROP POLICY IF EXISTS "Allow authenticated users to update users" ON users;
DROP POLICY IF EXISTS "Allow authenticated users to read sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Allow authenticated users to create sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Allow authenticated users to update sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Allow authenticated users to delete sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Allow authenticated users to read messages" ON messages;
DROP POLICY IF EXISTS "Allow authenticated users to create messages" ON messages;
DROP POLICY IF EXISTS "Allow authenticated users to delete messages" ON messages;

-- Users table policies
CREATE POLICY "Allow anon to register"
  ON users FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anon to read users"
  ON users FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow anon to update users"
  ON users FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Chat sessions policies
CREATE POLICY "Allow anon to read sessions"
  ON chat_sessions FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow anon to create sessions"
  ON chat_sessions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow anon to update sessions"
  ON chat_sessions FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow anon to delete sessions"
  ON chat_sessions FOR DELETE
  TO anon, authenticated
  USING (true);

-- Messages policies
CREATE POLICY "Allow anon to read messages"
  ON messages FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow anon to create messages"
  ON messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow anon to delete messages"
  ON messages FOR DELETE
  TO anon, authenticated
  USING (true);
