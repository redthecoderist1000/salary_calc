# Salary Calculator

A salary calculator for estimating actual take-home pay from a user's salary details, deductions, holidays, and payment cutoff schedule.

## Planned Functionality

The calculator will allow users to define:

- Basic salary and pay frequency
- Deductions such as taxes, benefits, insurance, and other adjustments
- Holidays or unpaid days that affect the calculation
- Payment cutoff dates and schedules
- Whether the calculation uses the previous cutoff, the current cutoff, or both

The result should show the estimated actual salary for the selected cutoff, along with a clear breakdown of the values used in the calculation.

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
