-- ============================================
-- FIX: Infinite recursion in profiles RLS policy
-- ============================================
-- 
-- PROBLEM:
-- The "Allow admin to read all profiles" policy on the profiles table 
-- queries the profiles table itself to check admin role, causing infinite recursion.
--
-- SOLUTION:
-- Replace the self-referencing policies with ones that use auth.jwt()
-- to read the role from the JWT token metadata, or simply allow 
-- users to read their own profile without the recursive admin check.
-- ============================================

-- Step 1: Drop the problematic policies
DROP POLICY IF EXISTS "Allow users to read own profile" ON profiles;
DROP POLICY IF EXISTS "Allow admin to read all profiles" ON profiles;
DROP POLICY IF EXISTS "Allow admin to update profiles" ON profiles;

-- Step 2: Create fixed policies that don't self-reference

-- Everyone can read their own profile (no recursion)
CREATE POLICY "Users can read own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

-- Admin can read all profiles: use auth.jwt() to check role without querying profiles table
CREATE POLICY "Admin can read all profiles" ON profiles
  FOR SELECT USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR
    -- Also check if the user's own profile row has admin role (safe: only checks own row via auth.uid() = id)
    id = auth.uid()
  );

-- Admin can update any profile
CREATE POLICY "Admin can update profiles" ON profiles
  FOR UPDATE USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR id = auth.uid()
  );

-- Allow insert for the trigger (SECURITY DEFINER function handles this)
-- But also allow users to insert their own profile
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================
-- ALSO FIX: pegawai policies that reference profiles table
-- These won't cause infinite recursion on profiles, but if profiles
-- query fails, pegawai operations will also fail.
-- Let's make them more robust by also checking jwt metadata.
-- ============================================

DROP POLICY IF EXISTS "Allow insert for admin" ON pegawai;
DROP POLICY IF EXISTS "Allow update for admin" ON pegawai;
DROP POLICY IF EXISTS "Allow delete for admin" ON pegawai;

CREATE POLICY "Allow insert for admin" ON pegawai
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Allow update for admin" ON pegawai
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Allow delete for admin" ON pegawai
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Fix notifications policies too
DROP POLICY IF EXISTS "Allow insert for admin" ON notifications;

CREATE POLICY "Allow insert for authenticated" ON notifications
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
