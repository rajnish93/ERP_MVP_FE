
# ERP Frontend

Next.js frontend application for the ERP System, built with PrimeReact and Tailwind CSS.

## Tech Stack

- **Next.js 16** - React framework with App Router
- **React 19** - UI library
- **TypeScript** - Type safety
- **PrimeReact** - UI component library
- **Tailwind CSS** - Utility-first CSS framework
- **Axios** - HTTP client for API calls

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- FastAPI backend running (default: http://localhost:8000)

### Installation

1. Install dependencies:

```bash
cd FE
npm install
# or
yarn install
# or
pnpm install
```

2. Create environment file:

```bash
cp .env.local.example .env.local
```

3. Update `.env.local` with your API URL if different:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

4. Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
FE/
├── app/                    # Next.js App Router
│   ├── dashboard/         # Dashboard pages
│   ├── login/             # Login page
│   ├── signup/            # Company signup page
│   ├── forgot-password/   # Password reset page
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Home page (redirects to login)
│   └── globals.css        # Global styles
├── lib/
│   └── api/               # API client utilities
│       ├── client.ts      # Axios instance
│       ├── auth.ts        # Authentication API
│       ├── companies.ts   # Companies API
│       ├── employees.ts   # Employees API
│       ├── expenses.ts    # Expenses API
│       └── assets.ts      # Assets API
├── components/            # Reusable components (to be added)
├── public/                # Static assets
└── package.json
```

## Features

### Authentication
- Login with email/password
- Company signup
- Password reset (forgot password)
- Protected routes with authentication check

### Dashboard
- Overview with statistics
- Employee management
- Asset management
- Expense management

### API Integration
- Axios-based API client with interceptors
- Automatic token management
- Error handling and redirects

## API Configuration

The frontend connects to the FastAPI backend. The API URL is configured in `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

The API client automatically:
- Adds JWT tokens to requests
- Handles 401 errors (redirects to login)
- Manages authentication state

## Development

### Build for Production

```bash
npm run build
npm start
```

### Linting

```bash
npm run lint
```

## Styling

- **PrimeReact Theme**: Lara Light Cyan (can be changed in `app/globals.css`)
- **Tailwind CSS**: Utility classes for custom styling
- **PrimeIcons**: Icon library included

## Next Steps

- [ ] Add form dialogs for creating/editing entities
- [ ] Implement role-based UI restrictions
- [ ] Add data tables with filtering and sorting
- [ ] Create expense approval workflow UI
- [ ] Add asset assignment UI
- [ ] Implement file upload for expense receipts
- [ ] Add charts and analytics
- [ ] Implement real-time updates

## References

- [Next.js Documentation](https://nextjs.org/docs)
- [PrimeReact Documentation](https://primereact.org/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)


