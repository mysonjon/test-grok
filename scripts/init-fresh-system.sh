#!/bin/bash

echo "🚀 Initializing Fresh Grok SDR System..."

# Ensure data directory exists with proper permissions
mkdir -p /app/data
chown nextjs:nodejs /app/data

# Run database migrations
echo "📀 Running database migrations..."
npx drizzle-kit migrate --config=drizzle.config.ts

# Seed the database
echo "🌱 Seeding database with sample data..."
npx tsx scripts/seed.ts

echo "✅ Fresh system initialization complete!"
echo "🎯 System ready at http://localhost:3000"
