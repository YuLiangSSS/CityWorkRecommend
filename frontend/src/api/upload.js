import request from './request'

export const uploadApi = {
  async upload(file) {
    const form = new FormData()
    form.append('file', file)
    try {
      const data = await request.post('/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      return data?.url || data
    } catch (error) {
      if (error?.isNetworkError) {
        return URL.createObjectURL(file)
      }
      throw error
    }
  }
}
