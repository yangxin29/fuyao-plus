<script setup lang="ts">
import { ref } from 'vue'
import { FyModal, useFyModalForm } from '@fuyao-plus/ui'
import { ElMessage } from 'element-plus'

type User = { name: string, phone: string, level: number, remark: string }

const visible = ref(false)
const dirty = ref(false)
const { form, defaultForm, fill, reset } = useFyModalForm<User>({
  name: '',
  phone: '',
  level: 1,
  remark: '',
})

function openEdit() {
  // fill 内部“数据到手再定基准”，回填不会被误判为脏
  fill({ name: '张三', phone: '13800000000', level: 2, remark: '这是一段可编辑的示例备注。' })
  visible.value = true
}

function onOk(done: () => void) {
  reset() // 保存成功后重置脏基准
  done() // 关闭弹窗
  ElMessage.success('保存成功')
}
</script>

<template>
  <el-button type="primary" @click="openEdit">
    编辑（开启脏检测）
  </el-button>
  <p class="hint">
    当前状态：<b>{{ dirty ? '已改动（关闭会触发二次确认）' : '未改动（保存按钮禁用）' }}</b>
  </p>

  <FyModal
    v-model:visible="visible"
    title="编辑用户"
    :dirty="true"
    :form="form"
    :default-form="defaultForm"
    @dirty-change="dirty = $event"
    @ok="onOk"
  >
    <el-form :model="form" label-width="70px">
      <el-form-item label="名称">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="手机号">
        <el-input v-model="form.phone" />
      </el-form-item>
      <el-form-item label="等级">
        <el-input-number v-model="form.level" :min="1" :max="5" />
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="form.remark" type="textarea" :rows="5" />
      </el-form-item>
    </el-form>
  </FyModal>
</template>

<style scoped>
.hint {
  margin: 10px 0 0;
  font-size: 13px;
  color: var(--fy-text-secondary);
}
</style>
