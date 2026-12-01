import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

// @testing-library/react only auto-registers cleanup when `afterEach` is
// a global (Vitest `globals: true`). This project imports from 'vitest'
// explicitly, so cleanup is registered here instead.
afterEach(() => {
  cleanup()
})
