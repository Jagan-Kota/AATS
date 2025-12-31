import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StackNavigationProp } from '@react-navigation/stack';

import { login, Role } from '../services/api';

type RootStackParamList = {
  Login: undefined;
  SuperAdmin: undefined;
  Employer: undefined;
  Employee: undefined;
};

type LoginScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Login'>;

interface Props {
  navigation: LoginScreenNavigationProp;
}

const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  const handleLogin = async () => {
    if (!email || !password || !selectedRole) {
      Alert.alert('Error', 'Please fill all fields and select a role');
      return;
    }

    setLoading(true);
    try {
      const response = await login(email, password, selectedRole);
      
      if (response.success) {
        // Store user session
        await AsyncStorage.setItem('userToken', response.data.token);
        await AsyncStorage.setItem('userRole', selectedRole);
        await AsyncStorage.setItem('userData', JSON.stringify(response.data.user));

        // Navigate based on role
        switch (selectedRole) {
          case 'SUPER_ADMIN':
            navigation.replace('SuperAdmin');
            break;
          case 'EMPLOYER':
            navigation.replace('Employer');
            break;
          case 'EMPLOYEE':
            navigation.replace('Employee');
            break;
        }
      } else {
        Alert.alert('Login Failed', response.message);
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Error', 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderRoleButton = (role: Role, title: string, description: string) => (
    <TouchableOpacity
      style={[
        styles.roleButton,
        selectedRole === role && styles.selectedRoleButton
      ]}
      onPress={() => setSelectedRole(role)}
    >
      <Text style={[
        styles.roleTitle,
        selectedRole === role && styles.selectedRoleTitle
      ]}>
        {title}
      </Text>
      <Text style={[
        styles.roleDescription,
        selectedRole === role && styles.selectedRoleDescription
      ]}>
        {description}
      </Text>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>Attendance System</Text>
          <Text style={styles.subtitle}>Select your role and login</Text>
        </View>

        <View style={styles.roleSelection}>
          <Text style={styles.sectionTitle}>Select Role</Text>
          
          {renderRoleButton(
            'SUPER_ADMIN',
            'Super Admin',
            'Manage organizations and system settings'
          )}
          
          {renderRoleButton(
            'EMPLOYER',
            'Employer',
            'Manage employees and attendance'
          )}
          
          {renderRoleButton(
            'EMPLOYEE',
            'Employee',
            'Mark attendance and view records'
          )}
        </View>

        <View style={styles.form}>
          <Text style={styles.sectionTitle}>Login</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={[styles.loginButton, !selectedRole && styles.disabledButton]}
            onPress={handleLogin}
            disabled={!selectedRole || loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.loginButtonText}>Login</Text>
            )}
          </TouchableOpacity>
        </View>

        {selectedRole === 'SUPER_ADMIN' && (
          <View style={styles.demoCredentials}>
            <Text style={styles.demoTitle}>Demo Credentials:</Text>
            <Text style={styles.demoText}>Email: jagan.kota2222@gmail.com</Text>
            <Text style={styles.demoText}>Password: Jagan#123</Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  roleSelection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  roleButton: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  selectedRoleButton: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f8ff',
  },
  roleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  selectedRoleTitle: {
    color: '#007AFF',
  },
  roleDescription: {
    fontSize: 14,
    color: '#666',
  },
  selectedRoleDescription: {
    color: '#007AFF',
  },
  form: {
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 15,
    fontSize: 16,
  },
  loginButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  demoCredentials: {
    backgroundColor: '#fff3cd',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  demoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#856404',
    marginBottom: 5,
  },
  demoText: {
    fontSize: 12,
    color: '#856404',
    marginBottom: 2,
  },
});

export default LoginScreen;
