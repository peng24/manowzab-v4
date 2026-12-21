<template>
  <img
    v-if="resolvedTier && resolvedTier.icon"
    :src="resolvedTier.icon"
    :alt="resolvedTier.label"
    :title="tooltip || resolvedTier.label"
    :class="['cust-tier-badge', `size-${size}`, `tier-${resolvedTier.id}`]"
    width="20"
    height="20"
    decoding="async"
    draggable="false"
  />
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
});

const resolvedTier = computed(() => {
  if (props.tier && props.tier.icon) return props.tier;
  if (props.tierId) return getCustomerTierById(props.tierId);
  return null;
});
</script>

<style scoped>
.cust-tier-badge {
  display: inline-block;
  object-fit: contain;
  vertical-align: -0.22em;
  flex-shrink: 0;
  user-select: none;
  -webkit-user-select: none;
  pointer-events: auto;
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
</style>
