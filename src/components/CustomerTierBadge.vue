<template>
  <span
    v-if="resolvedTier && resolvedTier.icon"
    :class="['cust-tier-wrap', `size-${size}`, `tier-${resolvedTier.id}`]"
    :title="tooltip || resolvedTier.label"
  >
    <img
      :src="resolvedTier.icon"
      :alt="resolvedTier.label"
      :class="['cust-tier-badge', `size-${size}`, `tier-${resolvedTier.id}`]"
      width="20"
      height="20"
      decoding="async"
      draggable="false"
    />
    <span v-if="shouldShowVipTag" :class="['cust-vip-pill', `tier-${resolvedTier.id}`]">
      VIP
    </span>
  </span>
</template>

<script setup>
import { computed } from "vue";
import { getCustomerTierById } from "../utils/customerTierUtils";

const props = defineProps({
  tier: { type: Object, default: null },
  tierId: { type: String, default: "" },
  tooltip: { type: String, default: "" },
  size: {
    type: String,
    default: "md",
    validator: (v) => ["sm", "md", "lg"].includes(v),
  },
  showVipTag: {
    type: Boolean,
    default: null,
  },
});

const resolvedTier = computed(() => {
  if (props.tier && props.tier.icon) return props.tier;
  if (props.tierId) return getCustomerTierById(props.tierId);
  return null;
});

const shouldShowVipTag = computed(() => {
  if (!resolvedTier.value?.isVip) return false;
  if (typeof props.showVipTag === "boolean") return props.showVipTag;
  return props.size !== "sm";
});
</script>

<style scoped>
.cust-tier-wrap {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  vertical-align: middle;
  flex-shrink: 0;
  user-select: none;
  -webkit-user-select: none;
  pointer-events: auto;
}

.cust-tier-badge {
  display: inline-block;
  object-fit: contain;
  flex-shrink: 0;
  user-select: none;
  -webkit-user-select: none;
}

.cust-tier-badge.size-sm {
  width: 16px;
  height: 16px;
}

.cust-tier-badge.size-md {
  width: 19px;
  height: 19px;
}

.cust-tier-badge.size-lg {
  width: 22px;
  height: 22px;
}

.cust-vip-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 5px;
  border-radius: 999px;
  font-size: 0.64rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1.25;
  flex-shrink: 0;
}

.cust-vip-pill.tier-gold {
  background: linear-gradient(135deg, #facc15, #d97706);
  color: #1c1917;
  border: 1px solid rgba(254, 240, 138, 0.7);
}

.cust-vip-pill.tier-royal {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: #eff6ff;
  border: 1px solid rgba(147, 197, 253, 0.75);
}

.cust-vip-pill.tier-diamond {
  background: linear-gradient(135deg, #a855f7, #06b6d4);
  color: #ffffff;
  border: 1px solid rgba(233, 213, 255, 0.8);
}
</style>
