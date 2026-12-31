pipeline {
    agent any

    environment {
        AWS_REGION     = 'us-east-1'
        AWS_ACCOUNT_ID = credentials('aws-account-id')
        ECR_REGISTRY   = "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
        IMAGE_TAG      = "${env.BUILD_NUMBER}"
        SERVICES       = "api-gateway user-service product-service order-service"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build Docker Images') {
            steps {
                script {
                    for (svc in env.SERVICES.split(' ')) {
                        echo "=== Building ${svc} ==="
                        sh "docker build -t ${ECR_REGISTRY}/marketplace-${svc}:${IMAGE_TAG} ./${svc}"
                    }
                }
            }
        }

        stage('Trivy Security Scan') {
            steps {
                script {
                    for (svc in env.SERVICES.split(' ')) {
                        echo "=== Scanning ${svc} with Trivy ==="
                        sh """
                            docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
                              aquasec/trivy:latest image \
                              --severity CRITICAL \
                              --exit-code 0 \
                              --no-progress \
                              ${ECR_REGISTRY}/marketplace-${svc}:${IMAGE_TAG}
                        """
                    }
                }
            }
        }

        stage('Login & Push to Amazon ECR') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'aws-credentials',
                        usernameVariable: 'AWS_ACCESS_KEY_ID',
                        passwordVariable: 'AWS_SECRET_ACCESS_KEY'
                    ),
                    string(
                        credentialsId: 'aws-session-token',
                        variable: 'AWS_SESSION_TOKEN'
                    )
                ]) {
                    script {
                        sh """
                            aws ecr get-login-password --region ${AWS_REGION} | \
                            docker login --username AWS --password-stdin ${ECR_REGISTRY}
                        """
                        for (svc in env.SERVICES.split(' ')) {
                            echo "=== Pushing ${svc} to ECR ==="
                            sh "docker push ${ECR_REGISTRY}/marketplace-${svc}:${IMAGE_TAG}"
                        }
                    }
                }
            }
        }
    }

    post {
        always {
            script {
                for (svc in env.SERVICES.split(' ')) {
                    sh "docker rmi ${ECR_REGISTRY}/marketplace-${svc}:${IMAGE_TAG} || true"
                }
            }
        }
        success {
            echo "Pipeline CI reussi : toutes les images sont scannees et publiees sur Amazon ECR."
        }
        failure {
            echo "Pipeline CI echoue : verifie les logs de build ou le rapport Trivy."
        }
    }
}