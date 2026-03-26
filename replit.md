# INDNO1 - Sports Live Streaming Platform

A Next.js 16 sports live streaming platform for a betting company, supporting Cricket, Football, Basketball, and Tennis.

## Architecture

### Tech Stack
- **Framework**: Next.js 16.2 (App Router, Turbopack)
- **Database**: PostgreSQL (Replit built-in)
- **Auth**: JWT tokens in httpOnly cookies + bcrypt password hashing
- **Animations**: Framer Motion
- **Styling**: Tailwind CSS v4

### Key Features
1. **YouTube Live Streaming** - Embed YouTube live feeds with autoplay
2. **Video Overlays** - Logo, banner, and full-screen ad overlays with countdown timer and auto-loop
3. **Drag-and-Drop Overlay Editor** - Visually drag overlays to any position on a video preview; resize with handle
4. **File Upload** - Upload images, GIFs, and videos (up to 20MB) for overlays; saved to `/public/uploads/`
5. **Real-Time Ad Control** - Admin "Start Ad" / "Stop Ad" buttons; StreamPlayer polls every 4s for live state changes; ad loops automatically
6. **Admin Dashboard** - Secure dashboard to manage streams, schedules, overlays
7. **Multi-Sport Support** - Cricket, Football, Basketball (tabs); Tennis in DB
8. **Homepage Random Rotation** - `HomeLivePlayer` shuffles live DB streams on load, auto-rotates every 30s, falls back to static embed if none live

## Database Schema

- `admin_users` - Admin login credentials (bcrypt hashed passwords)
- `streams` - YouTube URL, sport type, team names, schedule, live status; `ad_active` flag; `active_overlay_id` ref
- `overlays` - Logo/ad/banner overlays linked to streams; `pos_x`/`pos_y` (percentage), `width`, `height`, `opacity`, `ad_duration`

## Routes

### Public
- `/` - Homepage with existing components
- `/watch/[id]` - Watch a specific stream with overlays

### Admin (JWT protected)
- `/admin/login` - Admin login
- `/admin` - Dashboard (manage all streams)
- `/admin/streams/new` - Create a new stream
- `/admin/streams/[id]` - Edit stream + manage its overlays

### API
- `POST /api/auth/login` - Admin login
- `POST /api/auth/logout` - Admin logout
- `GET /api/auth/me` - Check session
- `GET /api/streams` - Public: list active streams (query: ?sport=, ?live=true)
- `GET /api/streams/[id]` - Public: single stream + overlays
- `GET /api/admin/streams` - Admin: all streams
- `POST /api/admin/streams` - Admin: create stream
- `PUT /api/admin/streams/[id]` - Admin: update stream
- `DELETE /api/admin/streams/[id]` - Admin: delete stream
- `POST /api/admin/overlays` - Admin: add overlay (with pos_x, pos_y)
- `PUT /api/admin/overlays/[id]` - Admin: update overlay (position/size auto-saved on drag)
- `DELETE /api/admin/overlays/[id]` - Admin: delete overlay
- `PUT /api/admin/streams/[id]/ad` - Admin: start/stop ad (sets ad_active, active_overlay_id)
- `POST /api/admin/upload` - Admin: upload image/GIF/video; returns /uploads/[filename]

## Security
- JWT tokens stored in httpOnly, secure, SameSite=Lax cookies
- bcrypt (cost 12) for password hashing
- All inputs validated and parameterized SQL queries (no injection risk)
- YouTube URL validation on both client and server
- Admin API endpoints check session on every request

## Default Admin Credentials
- **Username**: `admin`
- **Password**: `Admin@123`
- **IMPORTANT**: Change the password immediately via the database after first login

## Environment Variables
- `DATABASE_URL` - PostgreSQL connection string (auto-set by Replit)
- `JWT_SECRET` - JWT signing secret (auto-generated, stored in Replit secrets)

## Development
```bash
npm run dev   # Start dev server on port 5000
npm run build # Build for production
npm run start # Start production server on port 5000
```
