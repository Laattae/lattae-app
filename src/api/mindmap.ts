import { currentGoogleUser } from '../lib/auth'
import { fetchMindmap, serverEnabled } from './server'
import { createMindmapClient } from './mindmap-client.ts'

export const mindmapClient = createMindmapClient({ enabled: serverEnabled, currentUser: currentGoogleUser, fetchGraph: fetchMindmap })
