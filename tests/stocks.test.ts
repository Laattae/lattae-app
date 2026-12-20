import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createStockClient, type MasterStock } from '../src/api/stocks.ts'

const SAMSUNG: MasterStock = { code: '005930', name: '삼성전자', market: 'KOSPI', index: 'KOSPI200', alertMonitored: true, aliases: ['삼전'], businessTags: 31 }
const GYERYONG: MasterStock = { code: '013580', name: '계룡건설산업', market: 'KOSPI', index: null, alertMonitored: true, aliases: ['계룡건설'], businessTags: 0 }

function fakeFetch(body: unknown, status = 200) {
  const urls: string[] = []
  const fetcher = async (url: string) => { urls.push(url); return { ok: status < 400, status, json: async () => body } }
  return { urls, fetcher }
}

describe('stock master client', () => {
  it('searches the API and maps to the app Stock shape', async () => {
    const { urls, fetcher } = fakeFetch([SAMSUNG])
    const client = createStockClient('https://api.example.com/', fetcher)
    const found = await client.search(' 삼전 ')
    assert.equal(urls[0], 'https://api.example.com/api/stocks?q=%EC%82%BC%EC%A0%84&limit=20')
    assert.deepEqual(found, [{ code: '005930', name: '삼성전자', aliases: ['삼전'], keywords: [], sector: 'KOSPI', alertMonitored: true }])
  })
  it('looks up holdings by code once each and skips blank queries', async () => {
    const { urls, fetcher } = fakeFetch([SAMSUNG, GYERYONG])
    const client = createStockClient('https://api.example.com', fetcher)
    assert.deepEqual(await client.search('   '), [])
    const stocks = await client.byCodes(['005930', '013580', '005930'])
    assert.equal(urls.length, 1)
    assert.equal(urls[0], 'https://api.example.com/api/stocks?codes=005930,013580')
    assert.deepEqual(stocks.map((s) => s.name), ['삼성전자', '계룡건설산업'])
    assert.deepEqual(await client.byCodes([]), [])
  })
  it('is disabled without an API base and surfaces HTTP errors', async () => {
    assert.equal(createStockClient(undefined, fakeFetch([]).fetcher).enabled, false)
    await assert.rejects(createStockClient('https://api.example.com', fakeFetch({}, 500).fetcher).search('삼성'), /stocks 500/)
  })
  it('coalesces searches and caches equivalent code lookups', async () => {
    const { urls, fetcher } = fakeFetch([SAMSUNG, GYERYONG])
    const client = createStockClient('https://api.example.com', fetcher)
    await Promise.all([client.search('삼전'), client.search(' 삼전 ')])
    await client.search('삼전')
    await client.byCodes(['013580', '005930'])
    await client.byCodes(['005930', '013580', '005930'])
    assert.equal(urls.length, 2)
  })
})
