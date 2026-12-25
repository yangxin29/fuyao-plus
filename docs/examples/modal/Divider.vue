<script setup lang="ts">
import { ref } from 'vue'
import { FyModal } from '@fuyao-plus/ui'

const visible = ref(false)
const size = ref<'mini' | 'small' | 'medium' | 'large'>('medium')
const headerBordered = ref(true)
const footerBordered = ref<'auto' | boolean>('auto')
</script>

<template>
  <div class="ctrl">
    <span>尺寸</span>
    <el-select v-model="size" style="width: 120px">
      <el-option label="mini" value="mini" />
      <el-option label="small" value="small" />
      <el-option label="medium" value="medium" />
      <el-option label="large" value="large" />
    </el-select>
    <el-checkbox v-model="headerBordered">
      表头线
    </el-checkbox>
    <span>页脚线</span>
    <el-select v-model="footerBordered" style="width: 150px">
      <el-option label="auto（滚动后浮现）" value="auto" />
      <el-option label="常驻" :value="true" />
      <el-option label="隐藏" :value="false" />
    </el-select>
    <el-button type="primary" @click="visible = true">
      预览
    </el-button>
  </div>

  <FyModal
    v-model:visible="visible"
    title="分割线演示"
    :size="size"
    :header-bordered="headerBordered"
    :footer-bordered="footerBordered"
  >
    <p>把内容撑高后向下滚动：页脚线设为 <code>auto</code> 时，滚动后才浮现；<code>true</code> 常驻；<code>false</code> 隐藏。</p>
    <p v-for="i in 12" :key="i" class="line">
      占位内容行 {{ i }} —— 用于制造可滚动高度
    </p>
  </FyModal>
</template>

<style scoped>
.ctrl {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}
.line {
  margin: 6px 0;
  color: var(--fy-text-secondary);
}
</style>
