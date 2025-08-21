# 🤖 Grok-Powered SDR System

A comprehensive Sales Development Representative system powered by Grok AI, built with AgentKit for agentic workflows and Inngest for event-driven orchestration.

## 🎯 **Quick Start**

```bash
# 1. Clone and navigate
git clone <repository-url>
cd test-grok

# 2. Set your Grok API key (get one from https://x.ai/api)
echo "XAI_API_KEY=your-actual-grok-api-key-here" > .env

# 3. Start the development system
docker-compose up -d --build

# 4. Setup database (first run only)
docker-compose exec app npx drizzle-kit migrate
docker-compose exec app npm run db:seed

# 5. 🎉 Access your SDR system
# Main App: http://localhost:3000
# Inngest Dev Server: http://localhost:8288

# 6. Test AgentKit workflow
curl -X POST http://localhost:3000/api/leads/$(curl -s http://localhost:3000/api/leads | jq -r '.leads[0].id')/score
```

**That's it!** Your Grok SDR system is running with real AgentKit workflows. ✨

---

## 🚀 **What You Get**

### **✅ Complete SDR Automation**

- **Lead Scoring & Qualification** - AI-powered with configurable criteria
- **Personalized Outreach Generation** - Context-aware email drafting
- **Sales Pipeline Automation** - 5-stage pipeline with automated progression
- **Meeting Coordination** - Calendar integration and scheduling
- **Activity Timeline** - Complete interaction history

### **✅ AgentKit Integration**

- **Grok-4 AI Model** - Latest Grok model with AgentKit network orchestration
- **Event-Driven Workflows** - Inngest-powered background processing
- **Real-time Execution** - Watch workflows execute in the Inngest dashboard
- **Error Handling** - Comprehensive retry and fallback mechanisms

### **✅ Evaluation Framework**

- **A/B Testing** - Compare different prompts and strategies
- **Performance Metrics** - Score accuracy, conversion rates, response quality
- **Systematic Optimization** - Data-driven prompt improvement

---

## 🏗️ **System Architecture**

### **Tech Stack**

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS, shadcn/ui
- **AI Integration**: Grok API via AgentKit with intelligent fallbacks
- **Workflow Engine**: Inngest + AgentKit Networks for agent orchestration
- **Database**: SQLite + Drizzle ORM with type-safe queries
- **Deployment**: Docker + docker-compose for easy reproducibility

### **Key Components**

```
┌─────────────────┬──────────────────┬─────────────────┐
│   Frontend UI   │   AgentKit       │    Database     │
│   (Next.js)     │   Workflows      │   (SQLite)      │
├─────────────────┼──────────────────┼─────────────────┤
│ • Lead Dashboard│ • Scoring Agent  │ • Leads         │
│ • Pipeline View │ • Outreach Agent │ • Companies     │
│ • Evaluations   │ • Meeting Agent  │ • Interactions  │
│ • Activity Feed │ • Eval Framework │ • Agent Runs    │
└─────────────────┴──────────────────┴─────────────────┘
                          │
                    ┌─────────────┐
                    │   Inngest   │
                    │ Dev Server  │
                    │ (:8288)     │
                    └─────────────┘
```

---

## 📋 **System Requirements**

### **Docker Setup (Recommended)**

- Docker Engine 20.10+
- Docker Compose 2.0+
- 4GB RAM, 10GB disk space

---

## 🛠️ **Detailed Setup Options**

### **Option 1: Docker (Recommended)**

```bash
# Fresh setup (make sure to run sequentially in this order)
echo "XAI_API_KEY=your-grok-api-key" > .env
docker-compose up -d --build
docker-compose exec app npx drizzle-kit migrate
docker-compose exec app npm run db:seed

# Development commands
docker-compose logs -f app      # View app logs
docker-compose logs -f inngest  # View Inngest logs
docker-compose restart app      # Restart after .env changes

# Complete reset
docker-compose down --volumes && rm -rf data/
```

### **Option 2: Local Development**

```bash
# 1. Install dependencies
npm install

# 2. Setup database
npm run db:setup

# 3. Start Next.js (Terminal 1)
npm run dev

# 4. Start Inngest (Terminal 2)
npx inngest-cli@latest dev -u http://localhost:3000/api/inngest

# 5. Access at http://localhost:3000
```

---

## 🧪 **Testing the Complete System**

### **Verify Installation**

```bash
# Check API health
curl http://localhost:3000/api/leads
# Should return: {"leads": [...], "total": X}

# Check Inngest connection
curl http://localhost:8288/health
# Should return: {"status": "ok"}
```

### **Test AgentKit Workflows**

```bash
# Get a test lead ID
NEW_LEAD=$(curl -s http://localhost:3000/api/leads | jq -r '.leads[] | select(.stage == "NEW") | .id' | head -1)

# 1. Test Lead Scoring
curl -X POST "http://localhost:3000/api/leads/$NEW_LEAD/score"
# ✅ Should trigger AgentKit workflow and score the lead

# 2. Wait for processing and check result
sleep 10
curl -s "http://localhost:3000/api/leads/$NEW_LEAD" | jq '{name: (.lead.firstName + " " + .lead.lastName), score: .lead.score, stage: .lead.stage}'
# ✅ Should show updated score and stage

# 3. Watch real-time execution
# Visit http://localhost:8288 to see workflow execution
```

### **End-to-End Demo Flow**

1. **Lead Management** → `/leads` - View and manage leads
2. **AI Scoring** → Click "Score Lead" - Watch AgentKit evaluate
3. **Outreach Generation** → Click "Generate Outreach" - AI writes emails
4. **Pipeline Automation** → Leads auto-progress through stages
5. **Evaluation Framework** → `/evaluations` - A/B testing
6. **Real-time Monitoring** → `http://localhost:8288` - Inngest dashboard

---

## 🎛️ **Configuration**

### **Environment Variables**

Create `.env` file:

```bash
# Grok API (Optional - system works with demo mode)
XAI_API_KEY=your-grok-api-key

# Database (Auto-configured for Docker)
DATABASE_URL=file:./data/app.db

# Inngest (Auto-configured for Docker)
INNGEST_DEV=1
INNGEST_BASE_URL=http://inngest:8288
```

### **AgentKit Models**

The system uses Grok-4 via AgentKit's native adapter:

```typescript
// Configured in lib/agents/sdr-agent.ts
const model = grok({
  model: "grok-4-latest",
  apiKey: process.env.XAI_API_KEY,
});
```

---

## 🔍 **Troubleshooting**

### **Common Issues**

**🐳 Docker Issues**

```bash
# Port conflicts
docker-compose down && docker-compose up --build -d

# Permission issues
sudo chown -R $USER:$USER data/

# Clean rebuild
docker system prune -f && docker-compose build --no-cache
```

**🔌 Inngest Connection**

```bash
# Check Inngest is running
docker-compose logs inngest

# Verify function registration
curl http://localhost:8288/functions

# Test function trigger
curl -X POST http://localhost:3000/api/leads/test-id/score
```

**🤖 AgentKit Workflows**

```bash
# Check function execution
docker-compose logs app | grep -i "scoring\|agent\|workflow"

# Verify Grok API key
docker-compose exec app env | grep XAI_API_KEY

# Check database updates
docker-compose exec app sqlite3 data/app.db "SELECT id, score, stage FROM leads LIMIT 5;"
```

### **Debug Mode**

Enable detailed logging:

```bash
# View all container logs
docker-compose logs -f

# Check specific service
docker-compose logs -f app
docker-compose logs -f inngest

# Access container shell
docker-compose exec app sh
```

---

## 📊 **System Monitoring**

### **Key Endpoints**

- **Main App**: http://localhost:3000
- **API Health**: http://localhost:3000/api/leads
- **Inngest Dashboard**: http://localhost:8288
- **Function Status**: http://localhost:8288/functions

### **Performance Metrics**

- **CPU**: 0.5-1.0 cores typical usage
- **Memory**: 512MB-1GB for full system
- **Response Time**: <2s for API calls, 10-30s for AgentKit workflows
- **Throughput**: 100+ leads/hour scoring capacity

---

## 🎯 **Demo Data**

The system comes pre-loaded with:

- ✅ **10 Sample Leads** - Various industries and stages
- ✅ **3 Companies** - Complete company profiles
- ✅ **50+ Interactions** - Activity timeline data
- ✅ **6 Evaluation Runs** - A/B testing examples
- ✅ **Complete Pipeline** - All 5 sales stages represented

## 🛠️ **Quick Commands Reference**

```bash
# 🐳 Docker Operations
docker-compose up -d --build          # Start system
docker-compose logs -f app            # View app logs
docker-compose logs -f inngest        # View Inngest logs
docker-compose restart app            # Restart after .env changes
docker-compose down --volumes         # Stop + delete all data

# 🗄️ Database Operations
docker-compose exec app npx drizzle-kit migrate  # Run migrations
docker-compose exec app npm run db:seed          # Add sample data
docker-compose exec app sqlite3 data/app.db      # Access DB directly

# 🧪 Testing & Development
curl http://localhost:3000/api/leads                                      # Test API
curl -X POST http://localhost:3000/api/leads/$(curl -s http://localhost:3000/api/leads | jq -r '.leads[0].id')/score  # Test scoring
docker-compose exec app npm run dev               # Local development (alternative)
```

---

## 📞 **Support & Documentation**

### **Getting Help**

1. **Check Logs**: `docker-compose logs -f`
2. **Verify Setup**: Visit http://localhost:3000 and http://localhost:8288
3. **Test Workflows**: Use the curl commands above
4. **Database Issues**: Check `data/` directory permissions

### **Key Files**

- `docker-compose.yml` - Container orchestration
- `src/lib/inngest/functions.ts` - AgentKit workflow definitions
- `src/lib/agents/sdr-agent.ts` - Grok AI agent configuration
- `drizzle/schema.ts` - Database schema

---

## 🎉 **You're All Set!**

Your Grok-powered SDR system is now running with:

- ✅ **AgentKit workflows** executing on real leads
- ✅ **Inngest orchestration** handling event-driven processing
- ✅ **Grok AI** providing intelligent lead scoring and outreach
- ✅ **Complete sales pipeline** with automated progression
- ✅ **Real-time monitoring** via Inngest dashboard

**Access your system at: http://localhost:3000** 🚀

**Monitor workflows at: http://localhost:8288** 📊
