# BuildFlow ERP

BuildFlow is a modern construction ERP prototype built with Next.js and React. It presents a unified SaaS experience for construction teams to manage planning, procurement, site operations, finance, CRM, workforce, and project collaboration from a single platform.

## Overview

This project includes:

- A polished public landing experience for BuildFlow ERP
- Authentication flows for login, signup, password recovery, verification, and onboarding
- A role-based dashboard experience for executives, project managers, site teams, and finance users
- Core construction modules for BOQ planning, procurement, site operations, finance, documents, and settings
- Demo/mock data to showcase ERP workflows and analytics

## Key Features

- BOQ and planning workflows
- Procurement approvals and purchase tracking
- Site operations and project visibility
- Finance and reporting views
- CRM and lead management
- Workforce and attendance management
- AI Copilot experience and supporting UI
- Global search and role-switching navigation

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Framer Motion and GSAP for UI animation
- Recharts for analytics visuals
- Zustand, Zod, and React Hook Form for state and validation

## Project Structure

- src/app: route-based pages for public, authentication, and dashboard experiences
- src/components: shared UI and dashboard components
- src/lib: utilities, mock data, and AI gateway logic
- src/store: Zustand stores for ERP and UI state
- src/types: shared TypeScript definitions

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open http://localhost:3000 to view the app.

## Available Scripts

```bash
npm run dev
npm run build
npm run lint
```

## Notes

The current build is a product-style prototype with mock/demo data. Several modules and screens are designed to demonstrate the ERP experience and can be expanded further for real-world deployment.
