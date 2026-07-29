import { disableTool } from "eve/tools";

// Keep the orchestration graph explicit: the root can call only the two
// declared specialists, rather than spawning undifferentiated copies of itself.
export default disableTool();
