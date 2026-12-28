import request from './request'

export const customRoutesApi = {
  async quota() {
    return request.get('/custom-routes/quota')
  },
  async mine() {
    return request.get('/custom-routes/mine')
  },
  async submit(payload) {
    return request.post('/custom-routes', payload)
  }
}
