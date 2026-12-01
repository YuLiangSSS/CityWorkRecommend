import request from './request'
import { withFallback, paginate } from './fallback'
import { clone, topics } from '@/data/mock'
import { getMockState, updateMockState } from './mockStore'

export function normalizePost(post) {
  if (!post) return post
  const user = post.user || post.author || {}
  return {
    ...post,
    userId: post.userId ?? user.id,
    nickname: post.nickname || user.nickname || '巷游用户',
    avatar: post.avatar || user.avatar || '',
    level: post.level || user.level || (user.verified ? '已实名' : 'Lv.3'),
    images: parseImages(post.images),
    routeTitle: post.routeTitle || post.route?.title || '',
    routeId: post.routeId ?? post.route?.id,
    liked: Boolean(post.liked),
    topic: post.topic || ''
  }
}

function parseImages(images) {
  if (Array.isArray(images)) return images
  if (!images) return []
  try {
    const parsed = JSON.parse(images)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return String(images)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }
}

function normalizeComment(comment) {
  if (!comment) return comment
  const user = comment.user || comment.author || {}
  return {
    ...comment,
    userId: comment.userId ?? user.id,
    nickname: comment.nickname || user.nickname || '巷游用户',
    avatar: comment.avatar || user.avatar || ''
  }
}

function decoratePost(post, useLocalState = true) {
  const normalized = normalizePost(post)
  const state = getMockState()
  const liked = useLocalState
    ? Boolean(normalized.liked) || state.likedPostIds.includes(Number(normalized.id))
    : Boolean(normalized.liked)
  return {
    ...normalized,
    liked,
    likeCount: useLocalState
      ? state.postLikes[Number(normalized.id)] ?? normalized.likeCount ?? 0
      : normalized.likeCount ?? 0
  }
}

function findPost(id, state = getMockState()) {
  return state.posts.find((post) => Number(post.id) === Number(id))
}

export const communityApi = {
  async list(params = {}) {
    return withFallback(
      async () => {
        const data = await request.get('/posts', { params })
        return { ...data, records: (data.records || []).map((post) => decoratePost(post, false)) }
      },
      () => {
        let list = getMockState().posts.filter((post) => post.status !== 'OFFLINE')
        if (params.topic) list = list.filter((post) => post.topic === params.topic)
        if (params.routeId) list = list.filter((post) => Number(post.routeId) === Number(params.routeId))
        if (params.userId) list = list.filter((post) => Number(post.userId) === Number(params.userId))
        if (params.keyword) {
          list = list.filter((post) =>
            `${post.content} ${post.nickname}`.toLowerCase().includes(String(params.keyword).toLowerCase())
          )
        }
        const page = paginate(list, params.page, params.size)
        return { ...page, records: page.records.map(decoratePost) }
      }
    )
  },

  async create(payload) {
    return withFallback(
      async () => normalizePost(await request.post('/posts', payload)),
      () => {
        const state = getMockState()
        const route = state.posts.find((item) => Number(item.routeId) === Number(payload.routeId))
        const post = {
          id: Math.max(0, ...state.posts.map((item) => Number(item.id))) + 1,
          userId: state.user.id,
          nickname: state.user.nickname,
          avatar: state.user.avatar,
          level: state.user.level,
          content: payload.content,
          images: payload.images || [],
          routeId: payload.routeId || null,
          routeTitle: route?.routeTitle || payload.routeTitle || '',
          topic: payload.topic || '城市褶皱',
          likeCount: 0,
          commentCount: 0,
          repostCount: 0,
          liked: false,
          status: 'PUBLISHED',
          createdAt: new Date().toISOString()
        }
        updateMockState((current) => {
          current.posts.unshift(post)
          current.postLikes[post.id] = 0
          return current
        })
        return decoratePost(post)
      }
    )
  },

  async detail(id) {
    return withFallback(
      async () => decoratePost(await request.get(`/posts/${id}`), false),
      () => {
        const post = findPost(id)
        if (!post) throw new Error('动态不存在或已被删除')
        return decoratePost(post)
      }
    )
  },

  async like(id) {
    return withFallback(
      () => request.post(`/posts/${id}/like`),
      () => {
        const state = getMockState()
        const post = findPost(id, state)
        const liked = !state.likedPostIds.includes(Number(id))
        updateMockState((current) => {
          if (liked) current.likedPostIds.push(Number(id))
          else current.likedPostIds = current.likedPostIds.filter((postId) => postId !== Number(id))
          current.postLikes[id] = Math.max(0, (current.postLikes[id] ?? post.likeCount) + (liked ? 1 : -1))
          return current
        })
        return { liked, likeCount: getMockState().postLikes[id] }
      }
    )
  },

  async comments(id, params = {}) {
    return withFallback(
      async () => {
        const data = await request.get(`/posts/${id}/comments`, { params })
        const records = (data.records || data || []).map(normalizeComment)
        return Array.isArray(data)
          ? records
          : { ...data, records, total: data.total ?? records.length }
      },
      () => {
        const list = getMockState().comments[Number(id)] || []
        return paginate(list, params.page, params.size)
      }
    )
  },

  async addComment(id, payload) {
    return withFallback(
      async () => {
        const data = await request.post(`/posts/${id}/comments`, payload)
        return normalizeComment({
          id: data?.id || Date.now(),
          content: data?.content || payload.content,
          createdAt: data?.createdAt || new Date().toISOString(),
          nickname: data?.nickname || '我',
          ...data
        })
      },
      () => {
        const state = getMockState()
        const comment = {
          id: Date.now(),
          postId: Number(id),
          userId: state.user.id,
          nickname: state.user.nickname,
          avatar: state.user.avatar,
          content: payload.content,
          parentId: payload.parentId || null,
          createdAt: new Date().toISOString()
        }
        updateMockState((current) => {
          current.comments[id] = [...(current.comments[id] || []), comment]
          const post = findPost(id, current)
          if (post) post.commentCount = (post.commentCount || 0) + 1
          return current
        })
        return comment
      }
    )
  },

  async repost(id, comment = '') {
    return withFallback(
      () => request.post(`/posts/${id}/repost`, { comment }),
      () => {
        updateMockState((state) => {
          const post = findPost(id, state)
          if (post) post.repostCount = (post.repostCount || 0) + 1
          return state
        })
        return { success: true }
      }
    )
  },

  async topics() {
    return withFallback(
      async () => {
        const data = await request.get('/topics')
        return (data || []).map((item) => ({
          name: item.name || item.topic,
          count: Number(item.count || 0),
          description: item.description || '城市里正在发生的故事',
          color: item.color || '#E7EFE7'
        }))
      },
      () => clone(topics)
    )
  },

  async topicPosts(topic, params = {}) {
    return this.list({ ...params, topic })
  },

  async report(payload) {
    return withFallback(
      () => request.post('/reports', payload),
      () => ({ success: true, reportId: Date.now() })
    )
  }
}
