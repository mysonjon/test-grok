#!/bin/bash

# Docker initialization script for Grok SDR System
set -e

echo "🐳 Initializing Grok SDR System..."

# Create data directory if it doesn't exist
mkdir -p /app/data

# Check if database exists
if [ ! -f "/app/data/app.db" ]; then
    echo "📦 Setting up database..."
    
    # Run migrations
    npx drizzle-kit migrate
    
    # Run seed script if it exists
    if [ -f "/app/scripts/seed.ts" ]; then
        echo "🌱 Seeding database..."
        npx tsx scripts/seed.ts
    else
        echo "⚠️ Seed script not found, creating empty database"
        touch /app/data/app.db
    fi
    
    echo "✅ Database setup complete"
else
    echo "📂 Database already exists, skipping setup"
fi

echo "🚀 Starting Grok SDR System..."
exec "$@"
