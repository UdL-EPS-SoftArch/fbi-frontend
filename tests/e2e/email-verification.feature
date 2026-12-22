Feature: Email verification
  In order to use my new account
  As a newly registered student
  I want to confirm my email address through a link and ask for another one if it expires

  Scenario: A valid link confirms the email and leads to the login keeping the return address
    Given the verification link is accepted
    When I visit "/verify-email?token=a-valid-token&returnTo=%2Ftests%2F5"
    Then I should see "Email verified"
    And the link "Log in" should lead to "/login?returnTo=%2Ftests%2F5"

  Scenario: A valid link without a return address leads to the plain login
    Given the verification link is accepted
    When I visit "/verify-email?token=a-valid-token&returnTo=https%3A%2F%2Fevil.example"
    Then I should see "Email verified"
    And the link "Log in" should lead to "/login"

  Scenario: An expired or used link offers a new one
    When I visit "/verify-email?token=not-a-real-token"
    Then I should see the alert "This link has expired"
    When I follow the link "Request a new link"
    Then I should be on "/verify-email/resend"

  Scenario Outline: Asking for a new link never reveals whether the account exists
    When I visit "/verify-email/resend"
    And I ask for a new verification link for "<email>"
    Then I should see "If that address belongs to an unverified account, we sent it a new link."

    Examples:
      | email             |
      | demo@sample.app   |
      | nobody@sample.app |

  Scenario: Too many requests shows a countdown and blocks the button
    Given the backend rate limits "POST" "/email-verification-requests" for 3 seconds
    When I visit "/verify-email/resend"
    And I ask for a new verification link for "demo@sample.app"
    Then I should see the alert "Too many requests, please try again in"
    And the "Send new link" button should be disabled
    And the "Send new link" button should become enabled

  Scenario: The resend page fits a phone screen
    Given I use a phone screen
    When I visit "/verify-email/resend"
    Then the page should not scroll horizontally
