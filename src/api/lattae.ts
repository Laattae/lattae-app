import { createApplicationApi } from './application'
import { fetchAlerts, fetchPortfolio, putPortfolio, serverEnabled } from './server'
import { currentGoogleUser, googleAuthEnabled, signInWithGoogle, signOutGoogle } from '@/lib/auth'
import { stockClient } from './stocks'
import { fetchLiveMove } from './alert'
import { mindmapClient } from './mindmap'
import type { Portfolio } from '../types'

export type { AuthProvider, ExplorePage } from './application'
const storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = {
  getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: key => localStorage.removeItem(key),
}
const api = createApplicationApi({ storage, currentUser: currentGoogleUser, googleAuthEnabled,
  signInGoogle: signInWithGoogle, signOutGoogle: signOutGoogle, serverEnabled, fetchPortfolio, putPortfolio,
  stocks: stockClient, fetchLiveMove, fetchAlerts: uid => fetchAlerts(30, uid) })
export const { getSession, getAccount, getLastProvider, signIn, signOut, getPortfolio,
  listKeywords, searchStocks, getStocks, getAlertTargets, getMoveDetail, getHomeData, getMoves, getAlerts, getWatchGrid,
  searchCatalog, getReels, listExplore, listExplorePage, postFeedback, postReelEvent } = api

export async function savePortfolio(portfolio: Portfolio): Promise<void> {
  try { await api.savePortfolio(portfolio) } finally { mindmapClient.clear() }
}
