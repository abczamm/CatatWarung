import { test, expect } from '@playwright/test'

test.describe('CatatWarung End-to-End User Experience', () => {
  test('Landing dan Halaman Login ter-render dengan baik', async ({ page }) => {
    await page.goto('/login')

    // Verifikasi branding dan copy UI
    await expect(page.locator('h1')).toContainText('CatatWarung')
    await expect(page.getByRole('button', { name: /Masuk dengan Google/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /Kebijakan Privasi/i })).toBeVisible()
  })

  test('Halaman Kebijakan Privasi dapat dibuka', async ({ page }) => {
    await page.goto('/kebijakan-privasi')

    await expect(page.locator('h1')).toContainText('Kebijakan Privasi CatatWarung')
    await expect(page.getByText('Row Level Security (RLS)')).toBeVisible()
  })

  test('Akses ke Dashboard Admin diproteksi tanpa autentikasi admin', async ({ page }) => {
    await page.goto('/admin')

    // Harus dialihkan kembali ke login
    await expect(page).toHaveURL(/.*login/)
  })
})
