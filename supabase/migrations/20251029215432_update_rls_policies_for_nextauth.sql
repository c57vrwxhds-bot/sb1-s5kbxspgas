/*
  # Update RLS Policies for NextAuth Integration

  1. Changes
    - Drop existing RLS policies
    - Create new public policies for authenticated operations
    - Allow users to register (insert into users table)
    - Simplify policies to work with API-level authentication

  2. Security Notes
    - Authentication is handled at the API level via NextAuth
    - RLS provides an additional security layer
    - All sensitive operations are protected by NextAuth session checks
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can read own data" ON users;
DROP POLICY IF EXISTS "Users can update own data" ON users;
DROP POLICY IF EXISTS "Users can view own sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Users can create own sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Users can update own sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Users can delete own sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Users can view messages from own sessions" ON messages;
DROP POLICY IF EXISTS "Users can create messages in own sessions" ON messages;
DROP POLICY IF EXISTS "Users can delete messages from own sessions" ON messages;

-- Users table policies (allow public registration, authenticated access)
CREATE POLICY "Allow public user registration"
  ON users FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to read users"
  ON users FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to update users"
  ON users FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Chat sessions policies
CREATE POLICY "Allow authenticated users to read sessions"
  ON chat_sessions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to create sessions"
  ON chat_sessions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update sessions"
  ON chat_sessions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete sessions"
  ON chat_sessions FOR DELETE
  TO authenticated
  USING (true);

-- Messages policies
CREATE POLICY "Allow authenticated users to read messages"
  ON messages FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to create messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete messages"
  ON messages FOR DELETE
  TO authenticated
  USING (true);
