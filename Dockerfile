# Better Auth's database dependency requires Node.js 22 or newer.
FROM node:22-alpine

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json to leverage Docker cache
COPY package*.json ./
# Uncomment the next line if you use pnpm and have pnpm-lock.yaml
# COPY pnpm-lock.yaml ./

# Install dependencies (choose npm or pnpm)
# Keep native CSS packages available on Linux ARM64/musl and fail before the build if installation is incomplete.
RUN npm ci --include=optional \
    && node -e "require('lightningcss'); require('@tailwindcss/oxide')"
# If using pnpm, replace with:
# RUN npm install -g pnpm && pnpm install

# Copy all project files
COPY . .

# Build the Next.js application
ARG NEXT_PUBLIC_OPENSTOCK_DATA_MODE=cached
ENV NEXT_PUBLIC_OPENSTOCK_DATA_MODE=$NEXT_PUBLIC_OPENSTOCK_DATA_MODE
RUN NEXT_PHASE=phase-production-build \
    BETTER_AUTH_SECRET=build-only-secret \
    BETTER_AUTH_URL=http://localhost:3000 \
    FINNHUB_BASE_URL=https://finnhub.io/api/v1 \
    INNGEST_SIGNING_KEY=build-only-signing-key \
    INNGEST_EVENT_KEY=build-only-event-key \
    npm run build
RUN npm prune --omit=dev
# Or if using pnpm:
# RUN pnpm run build

# Expose the port Next.js runs on
EXPOSE 3000

# Start the Next.js production server
CMD ["npm", "start"]
# Or if using pnpm:
# CMD ["pnpm", "start"]
