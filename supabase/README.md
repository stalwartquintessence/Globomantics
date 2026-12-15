# Inquiries and the admin inbox (Supabase)

Visitors' inquiries are saved in your own Supabase project, and you read them in a private inbox on the site at **`/admin`**.

```
visitor's browser ──▶ submit_inquiry() ──▶ inquiries table ◀── you, signed in at /admin
```

- **The site only holds Supabase's public key.** It's meant for websites, but on its own it can't read anything: the database's row-level security decides.
- **Visitors can only submit.** Submissions go through one function, `submit_inquiry()`, which checks the fields, drops bots (a hidden honeypot field) and accepts at most 10 a minute and 500 a day. Visitors can never read inquiries.
- **Only accounts you list as admins can open the inbox.** Anyone else who signs in sees nothing.
- **Admins can mark, archive and delete, but not edit.** What a visitor wrote stays as they sent it.
- **It fits Supabase's free plan.** Free projects pause after a week without activity; opening the inbox or the site wakes them up.

The rules are in [`migrations/20261215000000_inquiries.sql`](migrations/20261215000000_inquiries.sql). [`inquiries.sql.test.js`](inquiries.sql.test.js) runs that SQL in a real Postgres and checks each rule.

## Setup (about 10 minutes)

### 1. Create the database tables
In your Supabase project, open **SQL Editor → New query**. Paste the whole migration file, then click **Run**. It's safe to run again later.

### 2. Create your login
Go to **Authentication → Users → Add user → Create new user**. Enter your email and a strong password, and tick **Auto Confirm User**.

### 3. Make that login an admin
Back in the **SQL Editor**, run this with your email:
```sql
insert into public.admins (user_id)
select id from auth.users where email = 'you@example.com';
```

### 4. Stop strangers from signing up
Go to **Authentication → Sign In / Providers → Email**, turn off **Allow new users to sign up**, and save. (They couldn't read anything anyway, but there's no reason to let them make accounts.)

### 5. Connect the site
Go to **Project Settings → API Keys** and copy:
- the **Project URL** (`https://xxxx.supabase.co`, also shown under **Data API**);
- the **publishable key** (`sb_publishable_…`), or the legacy **anon** key if your project only has that.

**Never use the secret or `service_role` key in the site.**

Then add both values to GitHub under **Settings → Secrets and variables → Actions → Variables**, as two repository **variables**:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

For local development, put the same two values in `.env.local` (copy `.env.example`).

### 6. Redeploy and test
Go to **Actions → Deploy to GitHub Pages → Run workflow**. Then send an inquiry from a house page, open `https://<your-site>/admin`, sign in, and it's in your inbox.

## Using the inbox
- **Inbox / Unread / Archived:** new inquiries are bold with a dot, and the browser tab shows how many are unread.
- **Opening one marks it read.** **Reply by email** opens your mail app with the visitor as recipient.
- **Archive** moves an inquiry out of the way, and **Delete** removes it for good.
- **The list refreshes** when you come back to the tab, or when you press **Refresh**.
- **Bookmark `/admin`.** It isn't linked from the site, and search engines are told not to index it.
