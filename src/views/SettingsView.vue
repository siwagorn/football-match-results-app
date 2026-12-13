<template>
  <div class="custom-card">
    <h2 class="settings-title">ตั้งค่าระบบ</h2>

    <div class="settings-options">
      <div class="setting-row-item">
        <div class="setting-info">
          <span class="setting-name">สิทธิ์การแก้ไขข้อมูล (Admin Passcode)</span>
          <span class="setting-desc">ใส่รหัสผ่านผู้ดูแลเพื่อปลดล็อกการกรอกคะแนน จัดการสัปดาห์ และทีม</span>
        </div>
        <div class="passcode-controls">
          <el-input
            :model-value="adminPasscode"
            type="password"
            placeholder="รหัสผ่าน"
            style="width: 140px;"
            show-password
            @input="saveAdminPasscode"
          />
          <el-tag :type="isAdmin ? 'success' : 'info'" size="small">
            {{ isAdmin ? 'ปลดล็อกแล้ว' : 'อ่านอย่างเดียว' }}
          </el-tag>
        </div>
      </div>

      <div class="setting-row-item">
        <div class="setting-info">
          <span class="setting-name">ส่งออกฐานข้อมูล (Export JSON)</span>
          <span class="setting-desc">ดาวน์โหลดประวัติผลคะแนนทุกสัปดาห์ไว้สำรองข้อมูล</span>
        </div>
        <el-button type="primary" plain @click="exportJsonData">
          <el-icon><Download /></el-icon> ส่งออก
        </el-button>
      </div>

      <div class="setting-row-item">
        <div class="setting-info">
          <span class="setting-name">กู้คืนฐานข้อมูล (Import JSON)</span>
          <span class="setting-desc">เลือกไฟล์สำรองข้อมูล JSON เพื่อกู้ประวัติคืน</span>
        </div>
        <el-button type="success" plain @click="importJsonData">
          <el-icon><Upload /></el-icon> นำเข้า
        </el-button>
      </div>

      <div class="setting-row-item">
        <div class="setting-info">
          <span class="setting-name text-danger">ล้างข้อมูลระบบทั้งหมด</span>
          <span class="setting-desc">ลบข้อมูลสัปดาห์ รายชื่อทีม และการแข่งขันทั้งหมดเพื่อเริ่มต้นใหม่</span>
        </div>
        <el-button type="danger" plain @click="resetAllData">
          <el-icon><Refresh /></el-icon> ล้างข้อมูล
        </el-button>
      </div>
    </div>

    <div class="info-footer">
      <p>{{ appName }}</p>
      <p>
        สถานะฐานข้อมูล:
        {{ isCloudConnected ? 'เชื่อมต่อ Cloudflare D1 แล้ว (พร้อมสำรองใน LocalStorage)' : 'โหมดออฟไลน์ (LocalStorage)' }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useFootballApp } from '../composables/useFootballApp';

const {
  appName,
  adminPasscode,
  isAdmin,
  isCloudConnected,
  saveAdminPasscode,
  exportJsonData,
  importJsonData,
  resetAllData,
} = useFootballApp();
</script>

<style scoped>
.settings-title {
  font-size: 1.15rem;
  margin-bottom: 16px;
}

.settings-options {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.setting-row-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-color);
  gap: 12px;
  flex-wrap: wrap;
}

.setting-row-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.setting-info {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 180px;
}

.setting-name {
  font-size: 0.9rem;
  font-weight: 600;
}

.text-danger {
  color: #ef4444;
}

.setting-desc {
  font-size: 0.76rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.passcode-controls {
  display: flex;
  gap: 8px;
  align-items: center;
}

.info-footer {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
  font-size: 0.72rem;
  color: var(--text-muted);
  text-align: center;
}

.info-footer p {
  margin: 2px 0;
}
</style>
