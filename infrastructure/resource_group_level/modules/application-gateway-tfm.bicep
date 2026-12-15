param location string
param gatewaySubnetId string
param tfsTfmIpId string
param tfmUIHostname string
param product string
param target string
param version string
param applicationGatewaySku object = {
  name: 'WAF_v2'
  tier: 'WAF_v2'
}
param autoscaleConfiguration object = {
  minCapacity: 1
  maxCapacity: 5
}

var applicationGatewayName = '${product}-${target}-${version}-tfm-gw'
var frontendPorts = [
  {
    name: 'appGatewayFrontendPort'
    properties: {
      port: 80
    }
  }]

var backendPools = [
  {
    name: 'appGatewayBackendPool'
    properties: {
      backendAddresses: [
        {
          fqdn: tfmUIHostname
        }
      ]
    }
  }]

var httpListeners = [
  {
    name: 'appGatewayHttpListener'
    properties: {
      frontendIPConfiguration: {
        id: resourceId('Microsoft.Network/applicationGateways/frontendIPConfigurations', applicationGatewayName, 'appGatewayFrontendIP')
      }
      frontendPort: {
        id: resourceId('Microsoft.Network/applicationGateways/frontendPorts', applicationGatewayName, 'appGatewayFrontendPort')
      }
      protocol: 'Http'
      hostNames: []
      requireServerNameIndication: false
    }
  }
]

var requestRoutingRules = [
  {
    name: 'rule1'
    properties: {
      ruleType: 'Basic'
      priority: 10010
      httpListener: {
        id: resourceId('Microsoft.Network/applicationGateways/httpListeners', applicationGatewayName, 'appGatewayHttpListener')
      }
      backendAddressPool: {
        id:  resourceId('Microsoft.Network/applicationGateways/backendAddressPools',applicationGatewayName, 'appGatewayBackendPool')
      }
      backendHttpSettings: {
        id: resourceId('Microsoft.Network/applicationGateways/backendHttpSettingsCollection', applicationGatewayName, 'appGatewayBackendHttpSettings')
      }
    }
  }]

resource wafPolicy 'Microsoft.Network/ApplicationGatewayWebApplicationFirewallPolicies@2024-10-01' = {
  name: '${applicationGatewayName}-waf-policy'
  location: location
  properties: {
    policySettings: {
      state: 'Enabled'
      mode: 'Prevention'
      requestBodyCheck: false
      maxRequestBodySizeInKb: 128
      fileUploadLimitInMb: 100
    }
    managedRules: {
      managedRuleSets: [
        {
          ruleSetType: 'OWASP'
          ruleSetVersion: '3.2'
        }
      ]
    }
  }
}

resource applicationGateway 'Microsoft.Network/applicationGateways@2024-10-01' = {
  name: applicationGatewayName
  location: location
  tags: {
    Environment: target
    Product: product
  }
  properties: {
    sku: applicationGatewaySku
    // Enable TLS 1.3 support with TLS 1.2 compatibility
    sslPolicy: {
      policyType: 'Predefined'
      policyName: 'AppGwSslPolicy20220101S'
    }
    gatewayIPConfigurations: [
      {
        name: 'appGatewayFrontendIP'
        properties: {
          subnet: {
            id: gatewaySubnetId
          }
        }
      }
    ]
    sslCertificates: []
    trustedRootCertificates: []
    trustedClientCertificates: []
    sslProfiles: []
    frontendIPConfigurations: [
      {
        name: 'appGatewayFrontendIP'
        properties: {
          privateIPAllocationMethod: 'Dynamic'
          publicIPAddress: {
            id: tfsTfmIpId
          }
        }
      }
    ]
    frontendPorts: frontendPorts
    backendAddressPools: backendPools
    loadDistributionPolicies: []
    backendHttpSettingsCollection: [
      {
        name: 'appGatewayBackendHttpSettings'
        properties: {
          port: 443
          protocol: 'Https'
          cookieBasedAffinity: 'Disabled'
          pickHostNameFromBackendAddress: true
          requestTimeout: 30
          probe: {
            id: resourceId('Microsoft.Network/applicationGateways/probes', applicationGatewayName, 'healthcheck')
          }
        }
      }
    ]
    backendSettingsCollection: []
    httpListeners: httpListeners
    listeners: []
    urlPathMaps: []
    requestRoutingRules: requestRoutingRules
    routingRules: []
    probes: [
      {
        name: 'healthcheck'
        properties: {
          protocol: 'Https'
          path: '/healthcheck?ag-tfm'
          interval: 30
          timeout: 120
          unhealthyThreshold: 8
          pickHostNameFromBackendHttpSettings: true
          minServers: 0
          match: {}
        }
      }
    ]
    rewriteRuleSets: []
    redirectConfigurations: []
    privateLinkConfigurations: []
    firewallPolicy: {
      id: wafPolicy.id
    }
    autoscaleConfiguration: autoscaleConfiguration
  }
}
