FROM mcr.microsoft.com/playwright:v1.49.1-noble

# Install Claude Code CLI
RUN npm install -g @anthropic-ai/claude-code

# Install EAS CLI
RUN npm install -g eas-cli

# Set working directory
WORKDIR /data

# Copy package files and install deps
COPY package.json package-lock.json* ./
RUN npm install

# Copy all source files
COPY . .

# Ensure required directories exist
RUN mkdir -p logs memory chat apps ideas config

# The orchestrator runs forever
CMD ["node", "src/orchestrator.js"]
