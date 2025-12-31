import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { NetInfo } from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Screens
import LoginScreen from './screens/LoginScreen';
import SuperAdminScreen from './screens/SuperAdminScreen';
import EmployerScreen from './screens/EmployerScreen';
import EmployeeScreen from './screens/EmployeeScreen';
import CameraScreen from './screens/CameraScreen';
import CalendarScreen from './screens/CalendarScreen';
import EmployeeTimingsScreen from './screens/EmployeeTimingsScreen';
import ViewEmployeesScreen from './screens/ViewEmployeesScreen';
import RegisterEmployeeScreen from './screens/RegisterEmployeeScreen';
import MyAttendanceScreen from './screens/MyAttendanceScreen';

// Services
import { initDatabase } from './services/database';
import { syncOfflineData } from './services/syncService';
import { initializeFaceDetection } from './services/faceDetection';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Employee Tab Navigator
const EmployeeTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Camera') {
            iconName = 'camera-alt';
          } else if (route.name === 'Calendar') {
            iconName = 'calendar-today';
          } else if (route.name === 'MyAttendance') {
            iconName = 'assignment';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen name="Camera" component={CameraScreen} />
      <Tab.Screen name="Calendar" component={CalendarScreen} />
      <Tab.Screen name="MyAttendance" component={MyAttendanceScreen} />
    </Tab.Navigator>
  );
};

// Employer Tab Navigator
const EmployerTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Camera') {
            iconName = 'camera-alt';
          } else if (route.name === 'Calendar') {
            iconName = 'calendar-today';
          } else if (route.name === 'EmployeeTimings') {
            iconName = 'schedule';
          } else if (route.name === 'ViewEmployees') {
            iconName = 'people';
          } else if (route.name === 'RegisterEmployee') {
            iconName = 'person-add';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen name="Camera" component={CameraScreen} />
      <Tab.Screen name="Calendar" component={CalendarScreen} />
      <Tab.Screen name="EmployeeTimings" component={EmployeeTimingsScreen} />
      <Tab.Screen name="ViewEmployees" component={ViewEmployeesScreen} />
      <Tab.Screen name="RegisterEmployee" component={RegisterEmployeeScreen} />
    </Tab.Navigator>
  );
};

const App = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    initializeApp();
  }, []);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected ?? false);
      
      // Sync data when coming online
      if (state.isConnected) {
        syncOfflineData();
      }
    });

    return () => unsubscribe();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize SQLite database
      await initDatabase();
      
      // Initialize TensorFlow and face detection models
      await initializeFaceDetection();
      
      // Check for stored user session
      const storedUserRole = await AsyncStorage.getItem('userRole');
      setUserRole(storedUserRole);
      
      setIsInitialized(true);
    } catch (error) {
      console.error('App initialization error:', error);
    }
  };

  if (!isInitialized) {
    // You can show a loading screen here
    return null;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={userRole ? userRole : 'Login'}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="SuperAdmin" component={SuperAdminScreen} />
        <Stack.Screen name="Employer" component={EmployerTabNavigator} />
        <Stack.Screen name="Employee" component={EmployeeTabNavigator} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default App;
