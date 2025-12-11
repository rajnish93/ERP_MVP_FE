# Frontend Features Documentation

## Overview
Full-featured ERP frontend application built with Next.js, PrimeReact, and Tailwind CSS, integrated with the FastAPI backend.

## Implemented Features

### 1. Authentication & Authorization
- ✅ Login page with OAuth2 password flow
- ✅ Company signup with admin user creation
- ✅ Password reset flow (forgot password + reset password)
- ✅ JWT token management with cookies
- ✅ Protected routes with authentication checks
- ✅ Role-based access control (Admin, HR, Employee)

### 2. Dashboard
- ✅ Overview dashboard with statistics
- ✅ Real-time stats for employees, assets, expenses
- ✅ Pending expenses counter
- ✅ Responsive card layout

### 3. Employees Management
- ✅ List all employees with DataTable
- ✅ Search and filter functionality
- ✅ Create new employee (Admin/HR only)
- ✅ Edit employee details (Admin/HR only)
- ✅ Delete employee (soft delete - Admin only)
- ✅ Status indicators (Active/Inactive)
- ✅ Role-based visibility

### 4. Expenses Management
- ✅ List all expenses with filtering
- ✅ Status filter (Pending, Approved, Rejected, Reimbursed)
- ✅ Submit new expense (All users)
- ✅ Edit expense (Own expenses only when pending)
- ✅ Delete expense (Own expenses only when pending)
- ✅ Approve expense (Admin/HR only)
- ✅ Reject expense with reason (Admin/HR only)
- ✅ View expense details
- ✅ Currency formatting
- ✅ Date formatting

### 5. Assets Management
- ✅ List all assets with filtering
- ✅ Status filter (Available, Assigned, Maintenance, Retired)
- ✅ Create new asset (Admin/HR only)
- ✅ Edit asset details (Admin/HR only)
- ✅ Delete asset (Admin only, unassigned only)
- ✅ Assign asset to employee (Admin/HR only)
- ✅ Unassign asset (Admin/HR only)
- ✅ Condition indicators
- ✅ Status indicators
- ✅ Employee assignment tracking

### 6. Users Management (Admin Only)
- ✅ List all company users
- ✅ Invite new user (create user account)
- ✅ Link to existing employee or create new employee record
- ✅ Deactivate user accounts
- ✅ Role assignment (HR, Employee)
- ✅ Access control (Admin only)

### 7. UI/UX Features
- ✅ Toast notifications for all actions
- ✅ Confirmation dialogs for destructive actions
- ✅ Loading states
- ✅ Error handling with user-friendly messages
- ✅ Responsive design
- ✅ PrimeReact components with Tailwind CSS styling
- ✅ DataTables with pagination, sorting, filtering
- ✅ Modal dialogs for forms
- ✅ Form validation
- ✅ Search functionality across all pages

### 8. Role-Based Features

#### Admin
- Full access to all features
- User management
- Employee CRUD
- Asset CRUD and assignment
- Expense approval/rejection
- User deactivation

#### HR
- Employee CRUD
- Asset CRUD and assignment
- Expense approval/rejection
- View all expenses

#### Employee
- View own expenses only
- Submit expenses
- Edit/delete own pending expenses
- View assigned assets only

## Technical Stack

- **Framework**: Next.js 16 (App Router)
- **UI Library**: PrimeReact 10.9.7
- **Styling**: Tailwind CSS 3.4.17
- **HTTP Client**: Axios
- **State Management**: React Context API
- **Authentication**: JWT tokens stored in cookies
- **TypeScript**: Full type safety

## File Structure

```
FE/
├── app/
│   ├── layout.tsx              # Root layout with Toast and providers
│   ├── page.tsx                # Home page (redirects to login)
│   ├── login/                  # Login page
│   ├── signup/                  # Company signup page
│   ├── forgot-password/         # Password reset request
│   ├── reset-password/          # Password reset form
│   └── dashboard/
│       ├── layout.tsx           # Dashboard layout with navigation
│       ├── page.tsx             # Dashboard overview
│       ├── employees/           # Employees management
│       ├── expenses/            # Expenses management
│       ├── assets/              # Assets management
│       └── users/               # Users management (Admin only)
├── lib/
│   ├── api/                    # API client functions
│   │   ├── auth.ts
│   │   ├── companies.ts
│   │   ├── employees.ts
│   │   ├── expenses.ts
│   │   ├── assets.ts
│   │   ├── users.ts
│   │   └── client.ts
│   ├── contexts/
│   │   └── UserContext.tsx    # User state management
│   ├── services/
│   │   └── toast.ts            # Toast notification service
│   ├── types.ts                 # Shared TypeScript types
│   └── utils.ts                # Utility functions
└── components/                  # Reusable components (future)
```

## API Integration

All API calls are handled through centralized API clients in `lib/api/`:
- Automatic JWT token injection
- Error handling and 401 redirects
- Type-safe request/response handling

## Environment Variables

Create a `.env.local` file:
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

## Running the Application

```bash
cd FE
npm install
npm run dev
```

The application will be available at `http://localhost:3000`

## Key Features Highlights

1. **Toast Notifications**: Global toast service for user feedback
2. **Confirmation Dialogs**: Safe deletion with PrimeReact ConfirmDialog
3. **Role-Based UI**: Components show/hide based on user role
4. **Form Validation**: Client-side validation with PrimeReact components
5. **Error Handling**: Comprehensive error handling with user-friendly messages
6. **Responsive Design**: Mobile-friendly layout with Tailwind CSS
7. **Type Safety**: Full TypeScript implementation
8. **Data Tables**: Advanced DataTable with sorting, filtering, pagination

## Future Enhancements

- [ ] File upload for expense receipts
- [ ] Advanced filtering options
- [ ] Export functionality (CSV, PDF)
- [ ] Charts and analytics
- [ ] Notifications system
- [ ] Audit logs
- [ ] Bulk operations
- [ ] Advanced search with filters

