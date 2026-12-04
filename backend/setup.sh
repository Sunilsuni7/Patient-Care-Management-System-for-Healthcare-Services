#!/bin/bash
# Quick Start Setup for Backend

echo "=========================================="
echo "Healthcare Backend - Quick Start Setup"
echo "=========================================="
echo ""

# Check if MongoDB is running
echo "Checking MongoDB connection..."
if ! command -v mongod &> /dev/null; then
    echo "⚠ MongoDB is not installed or not in PATH"
    echo "  Please install MongoDB from: https://www.mongodb.com/try/download/community"
    exit 1
fi

echo "✓ MongoDB found"
echo ""

# Check Node.js version
echo "Checking Node.js version..."
NODE_VERSION=$(node -v)
echo "✓ Node.js $NODE_VERSION"
echo ""

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
    echo "✓ Dependencies installed"
    echo ""
fi

# Create .env if it doesn't exist
if [ ! -f ".env" ]; then
    echo "Creating .env file..."
    cat > .env << EOF
PORT=5000
MONGODB_URI=mongodb://localhost:27017/healthcare
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
NODE_ENV=development
ADMIN_EMAIL=admin@email.com
ADMIN_PASSWORD=password123
ADMIN_NAME=System Administrator
EOF
    echo "✓ .env file created"
    echo "  Edit .env to change default settings"
    echo ""
fi

# Create admin account
echo "Creating initial admin account..."
node scripts/create_admin.js
echo ""

echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
echo ""
echo "To start the backend server, run:"
echo "  npm start"
echo ""
echo "Or for development with auto-reload:"
echo "  npm run dev"
echo ""
echo "Admin Login:"
echo "  Email: admin@email.com"
echo "  Password: password123"
echo ""
echo "API will be available at: http://localhost:5000"
echo ""
