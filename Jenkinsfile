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
        stage('Deploy to EC2') {
            steps {
                withCredentials([
                    usernamePassword(credentialsId: 'aws-credentials', usernameVariable: 'AWS_ACCESS_KEY_ID', passwordVariable: 'AWS_SECRET_ACCESS_KEY'),
                    string(credentialsId: 'aws-session-token', variable: 'AWS_SESSION_TOKEN'),
                    file(credentialsId: 'ec2-ssh-key', variable: 'SSH_KEY')
                ]) {
                    sh '''
                        chmod 400 $SSH_KEY
                        ssh -o StrictHostKeyChecking=no -i $SSH_KEY ec2-user@3.82.46.209 "
                            export AWS_ACCESS_KEY_ID='${AWS_ACCESS_KEY_ID}'
                            export AWS_SECRET_ACCESS_KEY='${AWS_SECRET_ACCESS_KEY}'
                            export AWS_SESSION_TOKEN='${AWS_SESSION_TOKEN}'
                            export AWS_DEFAULT_REGION='us-east-1'
                            export ECR_REGISTRY='731152376232.dkr.ecr.us-east-1.amazonaws.com'
                            export IMAGE_TAG='${BUILD_NUMBER}'

                            aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin \$ECR_REGISTRY
                            cd ~/marketplace
                            docker compose -f docker-compose.prod.yml pull
                            docker compose -f docker-compose.prod.yml up -d
                            docker image prune -f
                        "
                    '''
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