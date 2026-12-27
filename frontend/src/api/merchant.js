import request from './request'

export const merchantApi = {
  profile: () => request.get('/merchant/profile'),
  dashboard: () => request.get('/merchant/dashboard'),
  coupons: () => request.get('/merchant/coupons'),
  createCoupon: (payload) => request.post('/merchant/coupons', payload),
  updateCoupon: (id, payload) => request.put(`/merchant/coupons/${id}`, payload),
  setCouponStatus: (id, status) => request.put(`/merchant/coupons/${id}/status`, { status }),
  settlements: () => request.get('/merchant/settlements')
}
