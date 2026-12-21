// AI原生英语学习台 · 浏览器半边
//   - 左侧栏「AI原生英语学习台」入口（黑胶图标）
//   - 主区域 iframe 加载 Host 的 /english-workbench/ 工作台
//
// 照抄本机已验证的 dsh-xiaozhi-tutor client 写法：
//   sidebar.panellist 注册侧栏图标，main 注册主区面板。
window.__ModuleLoader__.load({
  id: 'dsh-english-workbench',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const PANEL = 'english-workbench'
    // v=2 缓存破局：换了地址，浏览器一定重新拉取，不再用旧的 iframe 内容
    const SRC = '/english-workbench/?v=2'

    // 侧栏图标：黑胶唱片（圆 + 内圈 + 中心点），与产品的主视觉一致
    function WorkbenchIcon(props) {
      const s = (props && props.size) || 18
      return h(
        'svg',
        {
          width: s,
          height: s,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('circle', { cx: 12, cy: 12, r: 4.4 }),
        h('circle', { cx: 12, cy: 12, r: 0.9, fill: 'currentColor', stroke: 'none' })
      )
    }

    function WorkbenchPanel() {
      return h('iframe', {
        src: SRC,
        title: 'AI原生英语学习台',
        allow: 'fullscreen; microphone',
        style: { width: '100%', height: '100%', border: 0, display: 'block' },
      })
    }

    function apply(ctx) {
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL, order: 9, label: () => 'AI原生英语学习台' },
          WorkbenchIcon
        )
      )
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL }, WorkbenchPanel))
    }

    exports.isPlugin = true
    exports.inject = ['slots']
    exports.apply = apply
    return module.exports
  },
})
