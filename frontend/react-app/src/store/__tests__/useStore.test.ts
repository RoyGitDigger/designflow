import { renderHook, act } from '@testing-library/react'
import { useStore } from '../useStore'

describe('useStore', () => {
  it('initializes with default state', () => {
    const { result } = renderHook(() => useStore())
    expect(result.current.user).toEqual({
      id: 'u1',
      name: 'John Doe',
      email: 'johndoe@nike.com',
      team: 'Footwear Innovation',
      role: 'designer'
    })
    expect(result.current.assets).toEqual([])
  })

  it('sets user', () => {
    const { result } = renderHook(() => useStore())
    const user = { id: '1', name: 'Test User', email: 'test@example.com' }
    
    act(() => {
      result.current.setUser(user)
    })
    
    expect(result.current.user).toEqual(user)
  })

  it('sets assets', () => {
    const { result } = renderHook(() => useStore())
    const assets = [{ id: '1', name: 'Asset 1', status: 'draft' }]
    
    act(() => {
      result.current.setAssets(assets)
    })
    
    expect(result.current.assets).toEqual(assets)
  })
})
