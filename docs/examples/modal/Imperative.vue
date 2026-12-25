<script setup lang="ts">
import { ref } from 'vue'
import { FyModal, type FyModalExpose } from '@fuyao-plus/ui'

const modalRef = ref<FyModalExpose>()

function open(row: unknown) {
  modalRef.value?.open(row)
}
</script>

<template>
  <div class="ctrl">
    <el-button type="primary" @click="open({ id: 7, name: '李四', amount: 1200 })">
      open(data) 打开并传数据
    </el-button>
    <span class="tip">父组件调用 ref.open(data) 开窗并携带数据，内容通过作用域插槽接收</span>
  </div>

  <FyModal ref="modalRef" title="命令式 open(data)" :dirty="false">
    <template #default="{ data }">
      <template v-if="data">
        <p>收到 <code>open(data)</code> 传入的数据：</p>
        <pre class="json">{{ data }}</pre>
      </template>
      <p v-else>
        尚未传入数据
      </p>
    </template>
  </FyModal>
</template>

<style scoped>
.ctrl {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}
.tip {
  font-size: 13px;
  color: var(--fy-text-secondary);
}
.json {
  padding: 12px;
  margin: 6px 0 0;
  background: var(--fy-bg-color, #f6f7f9);
  border-radius: 6px;
}
</style>
