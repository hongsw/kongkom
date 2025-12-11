FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm install

# Copy application
COPY . .

# Run the application (dev mode for development)
CMD ["npm", "run", "dev"]