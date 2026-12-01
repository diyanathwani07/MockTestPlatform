// Dashboard Screen for PrepMark Native (Post-Authentication)
import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { API_CONFIG } from '../config/apiConfig';

export default function DashboardScreen() {
  const { user, role, permissions, token, logout, loading, hasPermission, isAdminUser } = useAuth();

  const getRoleBadgeColor = (r) => {
    switch (r) {
      case 'superadmin':
        return '#EF4444';
      case 'admin':
        return '#F59E0B';
      default:
        return '#10B981';
    }
  };

  const tokenPreview = token
    ? `${token.substring(0, 16)}...${token.substring(token.length - 8)}`
    : 'None';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userAvatar}>
          <Text style={styles.avatarLetter}>
            {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.userName}>{user?.fullName || 'PrepMark User'}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>
      </View>

      {/* Role & Access Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Account & Permissions</Text>
          <View
            style={[
              styles.roleBadge,
              { backgroundColor: getRoleBadgeColor(role) + '22', borderColor: getRoleBadgeColor(role) },
            ]}
          >
            <Text style={[styles.roleBadgeText, { color: getRoleBadgeColor(role) }]}>
              {(role || 'user').toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Admin Capability Banner */}
        {isAdminUser() ? (
          <View style={styles.adminBanner}>
            <Text style={styles.adminBannerText}>★ Elevated Admin Privileges Active</Text>
          </View>
        ) : null}

        {/* Permissions List */}
        <Text style={styles.sectionTitle}>Assigned Permissions ({permissions?.length || 0})</Text>
        <View style={styles.chipGrid}>
          {permissions && permissions.length > 0 ? (
            permissions.map((perm, idx) => (
              <View key={idx} style={styles.chip}>
                <Text style={styles.chipText}>{perm}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>Standard Student Access</Text>
          )}
        </View>
      </View>

      {/* Session Security Details Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Session Security</Text>
        <Text style={styles.cardSubtitle}>Connected via PrepMark Token Storage</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Backend Host</Text>
          <Text style={styles.detailValue} numberOfLines={1}>
            {API_CONFIG.BASE_URL.replace('https://', '')}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>User ID</Text>
          <Text style={styles.detailValue}>{user?.id || user?._id || 'N/A'}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>JWT Token</Text>
          <Text style={styles.detailValueCode}>{tokenPreview}</Text>
        </View>
      </View>

      {/* Quick Verification Actions */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Feature Access Check</Text>
        <View style={styles.verificationList}>
          <View style={styles.checkRow}>
            <Text style={styles.checkIcon}>
              {hasPermission('student_dashboard') ? '✓' : '✗'}
            </Text>
            <Text style={styles.checkText}>Student Dashboard Access</Text>
          </View>
          <View style={styles.checkRow}>
            <Text style={styles.checkIcon}>
              {hasPermission('my_exams') ? '✓' : '✗'}
            </Text>
            <Text style={styles.checkText}>Exams & Mock Test Series</Text>
          </View>
          <View style={styles.checkRow}>
            <Text style={styles.checkIcon}>
              {hasPermission('manage_users') ? '✓' : '✗'}
            </Text>
            <Text style={styles.checkText}>User Management Privilege</Text>
          </View>
        </View>
      </View>

      {/* Logout Action */}
      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={logout}
        disabled={loading}
        activeOpacity={0.8}
      >
        {loading ? (
          <ActivityIndicator color="#EF4444" size="small" />
        ) : (
          <Text style={styles.logoutBtnText}>Sign Out of PrepMark Native</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.footerInfo}>
        PrepMark Dev Build • Physical Device Live Sync Active
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F12',
  },
  content: {
    padding: 20,
    paddingTop: 48,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  userAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#6E3FF3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarLetter: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
  },
  greeting: {
    color: '#9CA3AF',
    fontSize: 13,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  userEmail: {
    color: '#6B7280',
    fontSize: 13,
    marginTop: 2,
  },
  card: {
    backgroundColor: '#18181D',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#27272F',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 2,
    marginBottom: 12,
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: '#2A2A35',
    marginVertical: 14,
  },
  adminBanner: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  adminBannerText: {
    color: '#FCD34D',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionTitle: {
    color: '#D1D5DB',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#262633',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#373748',
  },
  chipText: {
    color: '#C4B5FD',
    fontSize: 11,
    fontWeight: '500',
  },
  emptyText: {
    color: '#6B7280',
    fontSize: 12,
    fontStyle: 'italic',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#22222B',
  },
  detailLabel: {
    color: '#9CA3AF',
    fontSize: 13,
  },
  detailValue: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '500',
    maxWidth: '60%',
  },
  detailValueCode: {
    color: '#A78BFA',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  verificationList: {
    marginTop: 8,
    gap: 10,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkIcon: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: 'bold',
    width: 22,
  },
  checkText: {
    color: '#D1D5DB',
    fontSize: 13,
  },
  logoutBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  logoutBtnText: {
    color: '#EF4444',
    fontSize: 15,
    fontWeight: '700',
  },
  footerInfo: {
    textAlign: 'center',
    color: '#4B5563',
    fontSize: 11,
    marginTop: 20,
  },
});
