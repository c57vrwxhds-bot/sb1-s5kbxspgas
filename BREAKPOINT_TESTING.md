# Breakpoint System Testing Guide

## Overview

The AI App Builder now includes a sophisticated user-intervention breakpoint system that allows users to pause, review, and edit the AI orchestration workflow at critical stages.

## Features Implemented

### 1. Breakpoint Types

The system pauses at these key stages:

- **Supervisor Planning**: After the Supervisor AI generates the architectural plan
- **Builder Generation**: After the Builder AI generates code
- **Code Review**: After the Supervisor reviews the generated code

### 2. User Intervention Modal

When a breakpoint is triggered, a responsive modal popup appears with:

- **Summary**: Clear description of what was completed
- **Content Preview**: Text content from the AI (plans, reviews)
- **Code Viewer**: Generated code files with syntax highlighting
- **Monaco Editor**: Inline code editing capabilities for modifications
- **Action Buttons**:
  - **Approve**: Continue with current state
  - **Edit**: Modify content or code before continuing
  - **Abort**: Stop the workflow completely

### 3. Security Features

- Input sanitization using DOMPurify to prevent injection attacks
- Server-side validation of all user edits
- ARIA labels for accessibility
- Responsive design for mobile and desktop

### 4. Session Management

- Breakpoint states persisted in Redis
- Session resumption after page refresh
- Automatic timeout after 5 minutes
- In-memory fallback when Redis unavailable

## Testing Instructions

### Prerequisites

1. Start the development server
2. Sign in to the application
3. Navigate to the chat page

### Test 1: Enable Breakpoints

1. Select **"Full Chain"** mode from the mode selector
2. Toggle the **"Enable Breakpoints"** switch to ON
3. Verify that a message appears: "Workflow will pause for user review"

### Test 2: Supervisor Planning Breakpoint

1. With breakpoints enabled, submit this prompt:
   ```
   Create a simple login form with email and password fields
   ```

2. Watch the orchestration steps:
   - Status: "Supervisor AI analyzing your request..."
   - Supervisor planning completes
   - **BREAKPOINT TRIGGERED**: Modal appears

3. In the modal, verify:
   - Title: "Supervisor Planning Complete"
   - Summary shows the architectural plan
   - Iteration badge shows "Iteration 1"

4. **Test Actions**:
   - Click **"Approve"** → Modal closes, Builder AI starts
   - OR Click **"Edit"** → Text area becomes editable
     - Modify the plan (e.g., add "Include password visibility toggle")
     - Click **"Save Edits"** → Changes saved, Builder AI uses updated plan
   - OR Click **"Abort"** → Workflow stops completely

### Test 3: Builder Generation Breakpoint

1. If you approved the supervisor plan, the Builder AI will generate code
2. **BREAKPOINT TRIGGERED**: Modal appears with generated code

3. Verify modal content:
   - Title: "Builder Code Generation Complete"
   - Generated files shown in tabs
   - Each file has a copy button

4. **Test Code Editing**:
   - Click **"Edit"** button
   - Switch to "Edit Code Files" tab
   - Monaco Editor loads with syntax highlighting
   - Modify the code (e.g., change a class name)
   - Click **"Save Edits"**
   - Verify changes are applied

### Test 4: Code Review Breakpoint

1. After Builder generation, Supervisor reviews the code
2. **BREAKPOINT TRIGGERED**: Modal appears with review results

3. Verify:
   - Title: "Code Review Complete"
   - Review content shows issues found (if any)
   - Can approve to continue or abort to stop

### Test 5: Multiple Iterations

1. Start a new chat with breakpoints enabled
2. Submit a prompt that will likely need iteration:
   ```
   Create a todo list app with authentication and real-time updates
   ```

3. At each breakpoint:
   - Review the AI's work
   - Make small edits to guide it
   - Observe how edits affect subsequent iterations

4. Verify the system respects the 3-iteration maximum

### Test 6: Abort Workflow

1. Enable breakpoints and submit any prompt
2. When the first breakpoint appears, click **"Abort"**
3. Verify:
   - Modal closes
   - Workflow stops
   - Error message appears: "Workflow aborted by user"
   - No further AI calls are made

### Test 7: Breakpoints Disabled

1. Toggle breakpoints OFF
2. Submit a prompt in "Full Chain" mode
3. Verify:
   - No modals appear
   - Workflow runs continuously
   - All orchestration steps complete automatically

### Test 8: Input Sanitization

1. Enable breakpoints and trigger any breakpoint
2. Click **"Edit"**
3. Try to inject malicious content:
   ```html
   <script>alert('XSS')</script>
   <img src=x onerror="alert('XSS')">
   ```
4. Save edits
5. Verify:
   - Malicious tags are stripped
   - Only plain text remains
   - No script execution occurs

### Test 9: Mobile Responsiveness

1. Resize browser to mobile width (375px)
2. Trigger a breakpoint
3. Verify:
   - Modal is responsive and usable
   - Buttons are accessible
   - Monaco Editor adjusts to screen size
   - All controls remain functional

### Test 10: Session Persistence

1. Enable breakpoints and submit a prompt
2. When a breakpoint appears, refresh the page
3. After re-authentication:
   - Session state is restored
   - Can resume or abort the workflow
   - History is maintained

## API Endpoints

### Toggle Breakpoints
```
POST /api/breakpoint/toggle
Body: { sessionId: string, enabled: boolean }
```

### Get Breakpoint Status
```
GET /api/breakpoint?id=<breakpointId>
```

### Resolve Breakpoint
```
POST /api/breakpoint
Body: {
  breakpointId: string,
  action: 'approve' | 'edit' | 'abort',
  edits?: { content?: string, codeFiles?: Array<{path, content}> }
}
```

## Expected Behavior

### When Breakpoints Enabled:
- Workflow pauses at each stage
- User must explicitly approve or edit to continue
- All edits are sanitized and validated
- Session state persists across refreshes

### When Breakpoints Disabled:
- Workflow runs continuously
- No user intervention required
- Standard orchestration with feedback loop
- Maximum 3 iterations automatically

## Security Considerations

1. **Input Sanitization**: All user inputs sanitized with DOMPurify
2. **Server Validation**: Backend validates all edit requests
3. **Session Security**: Breakpoints tied to authenticated sessions
4. **Timeout Protection**: 5-minute timeout prevents hung workflows
5. **XSS Prevention**: No raw HTML rendering from user input

## Troubleshooting

### Modal Doesn't Appear
- Check that "Full Chain" mode is selected
- Verify breakpoints are enabled (switch is ON)
- Check browser console for errors
- Ensure session ID is valid

### Edits Not Applied
- Verify you clicked "Save Edits" not "Edit"
- Check network tab for API call success
- Ensure content was actually modified
- Review sanitization logs

### Monaco Editor Not Loading
- Check internet connection (CDN dependency)
- Verify browser supports Monaco
- Clear browser cache and reload
- Check for console errors

## Performance Notes

- Polling interval: 1 second
- Breakpoint timeout: 5 minutes
- Redis key expiration: 1 hour
- In-memory fallback automatic

## Conclusion

The breakpoint system provides fine-grained control over the AI orchestration process, allowing users to guide, correct, and optimize the generated code at each critical stage. All interactions are secure, accessible, and persist across sessions.
