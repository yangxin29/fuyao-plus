export default {
  extends: ['stylelint-config-standard'],
  rules: {
    // 允许 CSS 自定义属性块内紧凑书写
    'custom-property-empty-line-before': null,
    // 组件库需保留必要的前缀/兼容写法
    'selector-class-pattern': null,
  },
}
