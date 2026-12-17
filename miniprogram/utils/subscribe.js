const { SUBSCRIBE_TEMPLATES } = require('./config')

/**
 * 微信订阅消息授权必须在用户点击事件里发起。
 * 用户同意后，平台可在对应业务节点发送一次订阅消息；拒绝也不影响主流程。
 */
function requestSubscribe(ids) {
  const tmplIds = (ids || []).filter(Boolean)
  if (!tmplIds.length || typeof wx.requestSubscribeMessage !== 'function') {
    return Promise.resolve({})
  }
  return new Promise((resolve) => {
    wx.requestSubscribeMessage({
      tmplIds,
      success: (res) => resolve(res || {}),
      fail: () => resolve({}),
      complete: () => {}
    })
  })
}

function requestTeamMessages() {
  return requestSubscribe([SUBSCRIBE_TEMPLATES.teamApprove, SUBSCRIBE_TEMPLATES.tripRemind])
}

function requestAuditMessage() {
  return requestSubscribe([SUBSCRIBE_TEMPLATES.audit])
}

module.exports = { requestSubscribe, requestTeamMessages, requestAuditMessage }
