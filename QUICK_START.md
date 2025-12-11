# Quick Start Guide

## Installation

1. **Navigate to FE directory:**
   ```bash
   cd FE
   ```

2. **Install dependencies:**
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. **Set up environment variables:**
   ```bash
   cp .env.local.example .env.local
   ```
   
   Edit `.env.local` if your backend runs on a different URL:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## First Steps

1. **Sign up a company:**
   - Go to `/signup`
   - Fill in company and admin details
   - Create your account

2. **Login:**
   - Use the admin email and password you created
   - You'll be redirected to the dashboard

3. **Explore:**
   - Dashboard: Overview statistics
   - Employees: View and manage employees
   - Assets: View and manage company assets
   - Expenses: View and manage expense reimbursements

## Development

### Project Structure

- `app/` - Next.js App Router pages and layouts
- `lib/api/` - API client functions for backend communication
- `components/` - Reusable React components
- `public/` - Static assets

### Key Features

- **Authentication**: JWT-based auth with automatic token management
- **Protected Routes**: Middleware protects dashboard routes
- **API Integration**: Full integration with FastAPI backend
- **Responsive Design**: Works on desktop and mobile
- **Type Safety**: Full TypeScript support

## Building for Production

```bash
npm run build
npm start
```

## Troubleshooting

### API Connection Issues

- Ensure the FastAPI backend is running on `http://localhost:8000`
- Check `.env.local` has the correct `NEXT_PUBLIC_API_URL`
- Verify CORS is enabled in the backend

### Authentication Issues

- Clear browser cookies if login fails
- Check browser console for error messages
- Verify JWT token is being stored in cookies

## Next Steps

- Add form dialogs for creating/editing entities
- Implement role-based UI restrictions
- Add data export functionality
- Create expense approval workflow UI
- Add file upload for expense receipts

