# Salary Calculator

A salary calculator for estimating actual take-home pay from a user's salary details, deductions, holidays, and payment cutoff schedule.

## Functionality

The calculator allows users to define:

- Basic salary and pay frequency
- Deductions such as taxes, benefits, insurance, and other adjustments
- Regular holidays and special non-working holidays
- Absences, overtime, and tardiness/undertime
- Required working hours per month
- Payment cutoff dates and schedules
- Whether the calculation uses the previous cutoff, the current cutoff, or both

The result shows an estimated actual salary and a breakdown of the values used in the calculation. Attendance adjustments use the hourly rate derived from the monthly basic salary and required monthly hours.

### Employment Profiles

The calculator supports selectable payroll profiles:

- **Private sector (DOLE)** - applies configurable holiday, rest-day, and overtime multipliers.
- **Government (CSC/DBM)** - avoids assuming a universal holiday premium because agency-specific rules and approved compensation policies may differ.

Holiday and payroll results are estimates, not legal advice. Verify them against current DOLE, CSC, DBM, BIR, SSS, PhilHealth, Pag-IBIG, and employer policies before using them for payroll.

## Data Storage

The planned storage option uses a simple local text file containing JSON values instead of a database. It will support:

- Saving the current calculation
- Saving multiple named salary scenarios
- Loading a saved calculation for editing or comparison

The proposed file location is `data/salary-data.json`. File reads and writes must be handled by server-side code or a Next.js API route; browser code cannot directly write to a project file.

## Suggested Features

- Currency selection and salary conversion between annual, monthly, biweekly, weekly, daily, and hourly amounts
- Gross-versus-net salary breakdown
- Support for bonuses, commissions, overtime, pension, and allowances
- Regional tax presets clearly labeled as estimates
- Side-by-side comparison of salary offers
- Export or print a salary summary
- Responsive layout and accessible form controls

## Getting Started

Install the dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Available Scripts

- `npm run dev` - Start the development server.
- `npm run build` - Create a production build.
- `npm run start` - Start the production server.
- `npm run lint` - Run ESLint.

## Learn More

This project uses [Next.js](https://nextjs.org), [React](https://react.dev), and [Tailwind CSS](https://tailwindcss.com).

- [Next.js Documentation](https://nextjs.org/docs)
- [Next.js Deployment Documentation](https://nextjs.org/docs/app/building-your-application/deploying)
