<script setup lang="ts">
import { FyButton, FyModal, useFyModalForm, type FyModalExpose } from '@fuyao-plus/ui'
import { ElMessage } from 'element-plus'
import { ref } from 'vue'
import DemoCard from '../components/DemoCard.vue'

// ---- 脏数据检测 ----
type DemoUser = {
  name: string
  phone: string
  level: number
  remark: string
}
const { form, defaultForm, fill, reset } = useFyModalForm<DemoUser>({
  name: '',
  phone: '',
  level: 1,
  remark: '',
})
const modalVisible = ref(false)
const isEdit = ref(false)

// ---- 尺寸 / 分割线（两个弹窗共用同一组控制） ----
const size = ref<'mini' | 'small' | 'medium' | 'large'>('small')
const headerBordered = ref(true)
const footerBordered = ref<'auto' | boolean>('auto')
const dividerVisible = ref(false)

// ---- 命令式 open(data) ----
const cmdRef = ref<FyModalExpose>()

function openAdd() {
  isEdit.value = false
  fill({ name: '', phone: '', level: 1, remark: '' })
  modalVisible.value = true
}
function openEdit() {
  isEdit.value = true
  // 模拟详情回填：fill 内部“数据到手再定基准”，不会误判为脏
  fill({ name: '张三', phone: '13800000000', level: 2, remark: '这是一段可编辑的示例备注。' })
  modalVisible.value = true
}
function onSave(done: () => void) {
  reset() // 保存成功后重置脏基准
  done() // 关闭弹窗
  ElMessage.success('保存成功')
}
function openCmd(data: unknown) {
  cmdRef.value?.open(data)
}
</script>

<template>
  <DemoCard
    title="脏数据检测 + 关闭二次确认"
    desc="未改动时「保存」禁用；改动后关闭触发确认，避免误关丢失编辑"
  >
    <div class="row">
      <FyButton @click="openAdd">
        新增
      </FyButton>
      <FyButton type="primary" @click="openEdit">
        编辑（带脏检测）
      </FyButton>
    </div>

    <FyModal
      v-model:visible="modalVisible"
      :title="isEdit ? '编辑用户' : '新增用户'"
      :size="size"
      :header-bordered="headerBordered"
      :footer-bordered="footerBordered"
      :dirty="true"
      :form="form"
      :default-form="defaultForm"
      @ok="onSave"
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
  </DemoCard>

  <DemoCard
    title="尺寸 + 可配置分割线"
    desc="header-bordered 控表头线；footer-bordered 支持 常驻 / 隐藏 / 滚动后浮现"
  >
    <div class="row wrap">
      <span class="lbl">尺寸</span>
      <el-select v-model="size" style="width: 120px">
        <el-option label="mini" value="mini" />
        <el-option label="small" value="small" />
        <el-option label="medium" value="medium" />
        <el-option label="large" value="large" />
      </el-select>
      <el-checkbox v-model="headerBordered">
        表头线
      </el-checkbox>
      <span class="lbl">页脚线</span>
      <el-select v-model="footerBordered" style="width: 160px">
        <el-option label="auto（滚动后浮现）" value="auto" />
        <el-option label="常驻" :value="true" />
        <el-option label="隐藏" :value="false" />
      </el-select>
      <FyButton type="primary" @click="dividerVisible = true">
        预览
      </FyButton>
    </div>

    <FyModal
      v-model:visible="dividerVisible"
      title="分割线演示"
      :size="size"
      :header-bordered="headerBordered"
      :footer-bordered="footerBordered"
    >
      <p>把内容撑高后向下滚动，观察页脚线在不同策略下的表现。</p>
      <p v-for="i in 12" :key="i" class="filler">
        占位内容行 {{ i }} —— 用于制造可滚动高度
      </p>
    </FyModal>
  </DemoCard>

  <DemoCard
    title="命令式 open(data)"
    desc="ref.open(data) 一步开窗并携带数据，内容通过作用域插槽接收"
  >
    <FyButton type="primary" @click="openCmd({ id: 7, name: '李四', amount: 1200 })">
      打开并传数据
    </FyButton>

    <FyModal ref="cmdRef" title="命令式演示" :dirty="false">
      <template #default="{ data }">
        <p v-if="data">
          收到 open(data) 传入的数据：
        </p>
        <pre v-if="data" class="json">{{ data }}</pre>
        <p v-else>
          尚未传入数据
        </p>
      </template>
    </FyModal>
  </DemoCard>
</template>

<style scoped>
.row {
  display: flex;
  gap: 12px;
  align-items: center;
}
.row.wrap {
  flex-wrap: wrap;
}
.lbl {
  font-size: 13px;
  color: var(--fy-text-secondary, #646a73);
}
.filler {
  margin: 6px 0;
  color: var(--fy-text-secondary, #646a73);
}
.json {
  padding: 12px;
  margin: 8px 0 0;
  font-size: 13px;
  background: var(--el-fill-color-light, #f6f7f9);
  border-radius: 8px;
}
</style>
