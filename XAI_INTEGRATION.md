# xAI Grok Integration Guide

## Overview

The AI App Builder now integrates with xAI's Grok API, featuring a sophisticated Supervisor-Builder AI system for app development assistance.

## Setup

### 1. Environment Variables

Add your xAI API key to `.env`:

```env
XAI_API_KEY=your-actual-xai-api-key-here
XAI_MODEL=grok-2-vision-1212
```

**Available Models:**
- `grok-2-1212` - Latest Grok 2 model (standard)
- `grok-2-vision-1212` - Grok 2 with vision capabilities (recommended, default)
- `grok-beta` - Deprecated (no longer available)

### 2. Get Your API Key

1. Visit [x.ai](https://x.ai) and sign up for an account
2. Navigate to the API section
3. Generate an API key
4. Copy the key to your `.env` file

## AI System Architecture

### Supervisor AI

**Role:** Expert coach and architectural advisor

**Responsibilities:**
- Analyze user requests and understand intent
- Break down tasks into actionable steps
- Provide architectural guidance (UI, backend, database)
- Review Builder outputs for issues
- Suggest fixes and improvements

**System Prompt:** Interprets app-building prompts and creates coaching instructions

### Builder AI

**Role:** Precise code generator

**Responsibilities:**
- Follow Supervisor instructions exactly
- Generate complete, production-ready code
- Use modern best practices
- Output structured files ready for use
- Include proper error handling

**System Prompt:** Builds functional code based on Supervisor guidance

## Features

### 1. Three AI Modes

**Supervisor Mode (Default)**
- Single AI call to Supervisor
- Best for planning and analysis
- Provides step-by-step guidance

**Full Chain Mode**
- Supervisor analyzes → Builder generates code
- Complete end-to-end solution
- Returns both analysis and implementation

**Stream Mode**
- Real-time streaming responses
- See AI thinking in real-time
- Better user experience for long responses

### 2. API Endpoints

#### `/api/chat/prompt`
Main chat endpoint with AI integration
- Supports all three modes
- Handles streaming
- Returns formatted responses

#### `/api/test-ai`
Test endpoint for debugging
- Tests full Supervisor-Builder chain
- Returns timing and token metrics
- Useful for development

### 3. Error Handling

**Retry Logic:**
- Up to 3 retry attempts
- Exponential backoff
- Handles rate limits automatically

**Rate Limit Handling:**
- Respects `retry-after` headers
- Automatic retry scheduling
- User-friendly error messages

### 4. Cost Optimization

**Token Counting:**
- Estimates tokens before API calls
- Tracks usage per request
- Calculates estimated costs

**Smart Prompting:**
- Efficient system prompts
- Context-aware requests
- Optimal temperature settings

## Usage

### In the Chat Interface

1. **Select Mode:**
   - Use the mode selector in the top-right
   - Choose based on your needs

2. **Enter Prompt:**
   - Describe what you want to build
   - Be specific about requirements

3. **View Response:**
   - Non-streaming: Wait for complete response
   - Streaming: Watch response build in real-time

### Using the Test Page

1. Navigate to `/test-ai`
2. Enter a test prompt
3. Click "Run Test"
4. View:
   - Supervisor instructions
   - Builder output
   - Timing metrics
   - Token usage
   - Estimated costs

## Example Prompts

### Simple Apps
```
Build a simple counter app with increment and decrement buttons
```

### Complex Features
```
Create a todo list app with:
- Add/remove tasks
- Mark as complete
- Filter by status
- Local storage persistence
```

### Full Stack
```
Build a blog platform with:
- User authentication
- Create/edit posts
- Comments system
- Markdown support
- Database integration
```

## Best Practices

### 1. Prompt Engineering

**Be Specific:**
- Include technical requirements
- Specify frameworks if needed
- Mention styling preferences

**Provide Context:**
- Mention existing code structure
- Note integration points
- State constraints

### 2. Mode Selection

**Use Supervisor Mode When:**
- Planning new features
- Need architectural guidance
- Want to understand approach

**Use Full Chain Mode When:**
- Need complete implementation
- Want code + explanation
- Building new components

**Use Stream Mode When:**
- Long responses expected
- Want real-time feedback
- Improved user experience

### 3. Error Recovery

**If API Fails:**
- Check API key in `.env`
- Verify key is valid
- Check rate limits
- Try again after delay

**If Response Quality is Poor:**
- Refine your prompt
- Add more context
- Break into smaller tasks
- Try different mode

## Cost Management

### Token Estimation

```
Prompt tokens: ~text.length / 4
Completion tokens: Varies by response
Total cost: (prompt * $0.005 + completion * $0.015) / 1000
```

### Optimization Tips

1. **Efficient Prompts:** Be concise but clear
2. **Mode Selection:** Use Supervisor for planning
3. **Caching:** Store common responses
4. **Batching:** Combine related requests

## Troubleshooting

### Common Issues

**"XAI_API_KEY is not configured"**
- Add key to `.env` file
- Restart development server
- Verify key format

**"Rate limit exceeded"**
- Wait for retry-after period
- Reduce request frequency
- Check account limits

**"AI processing failed"**
- Check network connection
- Verify API key validity
- Review error logs
- Try simpler prompt

## Demo Mode

If no API key is configured, the app runs in demo mode:
- Shows placeholder responses
- Explains how to enable AI
- Full UI functionality
- No actual API calls

## Development

### File Structure

```
lib/xai.ts              - Core xAI integration
app/api/chat/prompt/    - Main chat endpoint
app/api/test-ai/        - Test endpoint
components/ModeSelector - Mode switching UI
```

### Adding New Features

1. Update `lib/xai.ts` for new AI functions
2. Modify system prompts as needed
3. Update UI components
4. Test thoroughly
5. Update this documentation

## Support

For issues with:
- **xAI API:** Contact x.ai support
- **Integration:** Check GitHub issues
- **Features:** Open feature request
- **Bugs:** Report with logs

## Version History

- **v1.0:** Initial xAI Grok integration
- **v1.1:** Added streaming support
- **v1.2:** Supervisor-Builder system
- **v1.3:** Mode selector UI
- **v1.4:** Test endpoint and debugging

---

**Note:** Always keep your API keys secure. Never commit them to version control.
