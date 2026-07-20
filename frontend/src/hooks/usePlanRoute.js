import { useMutation } from '@tanstack/react-query'
import { planRoute } from '../services/api'

export const usePlanRoute = (options = {}) =>
  useMutation({
    mutationFn: planRoute,
    ...options,
  })
